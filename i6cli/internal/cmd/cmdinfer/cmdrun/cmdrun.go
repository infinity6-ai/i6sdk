package cmdrun

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'run' command under 'i6 infer'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag        string
		partitionsFlags    []string
		partitionsJsonFlag string
		paramsJsonFlag     string
		eventTableFlag     string
	)

	cmd := &cobra.Command{
		Use:   "run <model-name>",
		Short: "Execute interactive ML inference and scoring",
		Long: `Executes the end-to-end 3-step recommendation inference pipeline:
1. Candidate generation via local cached SQLite query
2. TensorFlow remote scoring via server API
3. Recommendation hydration and ranking`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			modelName := args[0]
			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			targetDataset, err := cliconfig.ResolveDataset(datasetFlag, cfg, c)
			if err != nil {
				return err
			}

			partitionsMap, err := clipartitions.Resolve(partitionsFlags, partitionsJsonFlag)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, err)
			}

			var queryParams any
			if paramsJsonFlag != "" {
				raw := paramsJsonFlag
				if strings.HasPrefix(raw, "@") {
					content, err := os.ReadFile(strings.TrimPrefix(raw, "@"))
					if err != nil {
						return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to read params file: %w", err))
					}
					raw = string(content)
				}
				if err := json.Unmarshal([]byte(raw), &queryParams); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid params-json: %w", err))
				}
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			var eventTable laketbnamez.TableName
			if eventTableFlag != "" {
				eventTable = laketbnamez.MustParse(eventTableFlag)
			} else if fn, ok := sdkspecz.FindInferFunc(modelName); ok {
				eventTable = fn.InferSpec().EventTable
			}

			opts := infer.QueryOptions{
				Dataset:    targetDataset,
				ModelName:  modelName,
				Partitions: partitionsMap,
				Params:     queryParams,
				EventTable: eventTable,
			}

			resultMap, err := cli.Lowlevel().Infer().Run(c, opts)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("inference failed: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := formatInferResult(resultMap)

			logger.Debug(c, "infer-run-complete", map[string]any{
				"dataset":    targetDataset,
				"model_name": modelName,
				"partitions": partitionsMap,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")
	cmd.Flags().StringArrayVar(&partitionsFlags, "partitions", nil, "Partition 'k=v&x=y' pairs (repeatable, or I6_CLI_PARTITIONS)")
	cmd.Flags().StringVar(&partitionsJsonFlag, "partitions-json", "", "Partition key-values as JSON string or @filepath")
	cmd.Flags().StringVar(&paramsJsonFlag, "params-json", "", "Custom inference parameters JSON or @filepath")
	cmd.Flags().StringVar(&eventTableFlag, "event-table", "", "Target lake table for telemetry ingestion")

	return cmd
}

func formatInferResult(resultMap map[string]any) outfmt.Data {
	data := outfmt.Data{
		JSON: resultMap,
	}

	rawResults, ok := resultMap["results"].([]any)
	if !ok || len(rawResults) == 0 {
		data.Rows = [][]string{}
		data.Headers = []string{"Index", "Rating", "SKUs"}
		return data
	}

	data.Headers = []string{"Index", "Rating", "SKUs"}
	for i, item := range rawResults {
		m, ok := item.(map[string]any)
		if !ok {
			continue
		}
		ratingStr := fmt.Sprintf("%v", m["rating"])
		var skus []string
		if rawSkus, ok := m["skus"].([]any); ok {
			for _, sku := range rawSkus {
				if skuMap, ok := sku.(map[string]any); ok {
					if id, ok := skuMap["sku_id"]; ok {
						skus = append(skus, fmt.Sprintf("%v", id))
					}
				}
			}
		}
		data.Rows = append(data.Rows, []string{
			fmt.Sprintf("%d", i+1),
			ratingStr,
			strings.Join(skus, ", "),
		})
	}

	return data
}
