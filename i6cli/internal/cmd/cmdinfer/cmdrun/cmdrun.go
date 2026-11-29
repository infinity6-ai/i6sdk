package cmdrun

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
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
		versionFlag        string
		skusFlag           string
		paramsFlag         string
		userIdFlag         string
		sessionIdFlag      string
		eventApiFlag       string
		limitFlag          int
		sqliteUrlFlag      string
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
			if _, ok := partitionsMap["store_id"]; !ok {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("partition \"store_id\" is required (provide --partitions store_id=<val> or I6_CLI_PARTITIONS)"))
			}

			modelVersion := versionFlag
			if modelVersion == "" {
				modelVersion = partitionsMap["version"]
			}
			if modelVersion == "" {
				modelVersion = "v1"
			}
			partitionsMap["version"] = modelVersion

			userId := userIdFlag
			if userId == "" {
				userId = "u-anon-" + uuid.New().String()[:8]
			}
			sessionId := sessionIdFlag
			if sessionId == "" {
				sessionId = "s-anon-" + uuid.New().String()[:8]
			}

			var queryParams any
			if paramsFlag != "" {
				raw := paramsFlag
				if strings.HasPrefix(raw, "@") {
					content, err := os.ReadFile(strings.TrimPrefix(raw, "@"))
					if err != nil {
						return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to read params file: %w", err))
					}
					raw = string(content)
				}
				var parsed any
				if err := json.Unmarshal([]byte(raw), &parsed); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid params JSON: %w", err))
				}
				queryParams = parsed
			} else if skusFlag != "" {
				skuList := strings.Split(skusFlag, ",")
				var skusObj []map[string]string
				for _, s := range skuList {
					trimmed := strings.TrimSpace(s)
					if trimmed != "" {
						skusObj = append(skusObj, map[string]string{"sku_id": trimmed})
					}
				}
				queryParams = map[string]any{"skus": skusObj}
			} else {
				queryParams = map[string]any{"skus": []any{}}
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			eventApi := eventApiFlag
			if eventApi == "" {
				if modelName == "relevance-fashion-fbt" {
					eventApi = "IngestzEventRelevanceFashionEvent"
				} else {
					eventApi = "none"
				}
			}

			opts := infer.QueryOptions{
				Dataset:    targetDataset,
				ModelName:  modelName,
				Partitions: partitionsMap,
				Params:     queryParams,
				UserId:     userId,
				SessionId:  sessionId,
				EventApi:   eventApi,
				Limit:      limitFlag,
				SqliteUrl:  sqliteUrlFlag,
			}

			resultMap, err := cli.Infer().Run(c, opts)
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
				"version":    modelVersion,
				"partitions": partitionsMap,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	cmd.Flags().StringArrayVar(&partitionsFlags, "partitions", nil, "Partition 'k=v&x=y' pairs (repeatable, or I6_CLI_PARTITIONS)")
	cmd.Flags().StringVar(&partitionsJsonFlag, "partitions-json", "", "Partition key-values as JSON string or @filepath")
	cmd.Flags().StringVar(&versionFlag, "version", "v1", "Model version (default: v1)")
	cmd.Flags().StringVar(&skusFlag, "skus", "", "Comma-separated list of SKU IDs for candidate generation")
	cmd.Flags().StringVar(&paramsFlag, "params", "", "Custom inference parameters JSON or @filepath")
	cmd.Flags().StringVar(&userIdFlag, "user-id", "", "User identifier for attribution tracking")
	cmd.Flags().StringVar(&sessionIdFlag, "session-id", "", "Session identifier for attribution tracking")
	cmd.Flags().StringVar(&eventApiFlag, "event-api", "", "Event API for telemetry tracking (e.g. IngestzEventRelevanceFashionEvent or none)")
	cmd.Flags().IntVar(&limitFlag, "limit", 10, "Maximum number of recommendations to return")
	cmd.Flags().StringVar(&sqliteUrlFlag, "sqlite-url", "", "Custom presigned SQLite download URL")

	return cmd
}

func formatInferResult(resultMap map[string]any) outfmt.Data {
	data := outfmt.Data{
		JSON: resultMap,
	}

	rawResults, ok := resultMap["results"].([]any)
	if !ok || len(rawResults) == 0 {
		data.Headers = []string{"Property", "Value"}
		data.Rows = [][]string{
			{"Status", "success"},
			{"Results", "0 recommendations found"},
		}
		return data
	}

	headers := []string{"SKU ID", "Rating", "Matching SKUs"}
	var rows [][]string
	var quietIds []string

	for _, item := range rawResults {
		if itemMap, ok := item.(map[string]any); ok {
			var matching []string
			if skusList, ok := itemMap["skus"].([]any); ok {
				for _, sk := range skusList {
					if skMap, ok := sk.(map[string]any); ok {
						if id, ok := skMap["sku_id"]; ok {
							matching = append(matching, fmt.Sprintf("%v", id))
						}
					}
				}
			}

			skuId := ""
			if id, ok := itemMap["sku_id"]; ok && id != nil {
				skuId = fmt.Sprintf("%v", id)
			}
			if skuId == "" && len(matching) > 0 {
				skuId = matching[0]
			}

			ratingStr := "-"
			if r, ok := itemMap["rating"]; ok && r != nil {
				ratingStr = fmt.Sprintf("%.4f", r)
			}

			matchingStr := strings.Join(matching, ", ")
			if matchingStr == "" {
				matchingStr = skuId
			}

			rows = append(rows, []string{skuId, ratingStr, matchingStr})
			quietIds = append(quietIds, skuId)
		}
	}

	data.Headers = headers
	data.Rows = rows
	data.QuietId = quietIds
	return data
}
