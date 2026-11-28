package cmdsummary

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapiloadresultbatchsummary"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'summary' command under 'ingest'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag string
		storeIdFlag string
	)

	cmd := &cobra.Command{
		Use:   "summary [<dataset>] <table>",
		Short: "View last successful batch ingestion validation summary",
		Long:  `Queries the ingestion service to display validation stats, row count, and column summaries for the last ingested batch.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.RangeArgs(1, 2),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)
			cfg, _ := cliconfig.ResolveConfig(profile, c)

			var targetDataset string
			var targetTable string

			if len(args) == 2 {
				targetDataset = args[0]
				targetTable = args[1]
			} else {
				targetTable = args[0]
				if datasetFlag != "" {
					targetDataset = datasetFlag
				} else {
					ds, err := cliconfig.ResolveDataset("", cfg, c)
					if err != nil {
						return err
					}
					targetDataset = ds
				}
			}

			if targetDataset == "" {
				ds, err := cliconfig.ResolveDataset("", cfg, c)
				if err != nil {
					return err
				}
				targetDataset = ds
			}

			var ds lakedsz.Dataset
			if err := checked.Set(&ds, targetDataset); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid dataset %q: %w", targetDataset, err))
			}

			var tb laketbnamez.TableName
			if err := checked.Set(&tb, targetTable); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid table %q: %w", targetTable, err))
			}

			var stId storeid.StoreId
			if storeIdFlag != "" {
				if err := checked.Set(&stId, storeIdFlag); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid store id %q: %w", storeIdFlag, err))
				}
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			api := &dszapiloadresultbatchsummary.Api{
				Req: &dszapiloadresultbatchsummary.Req{
					Params: &dszapiloadresultbatchsummary.ReqParams{
						Dataset: ds,
					},
					Query: &dszapiloadresultbatchsummary.ReqQuery{
						Table:   tb,
						StoreId: stId,
					},
				},
			}

			status, err := cli.Apis().DszResultLastBatchSummary(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to get batch summary: %w", err))
			}
			if status == 404 {
				return exitcode.New(exitcode.NotFound, fmt.Sprintf("no batch summary found for dataset %q table %q", targetDataset, targetTable))
			}
			if status >= 400 || api.Resp == nil || api.Resp.Payload == nil || api.Resp.Payload.Data == nil || api.Resp.Payload.Data.Resp == nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("server returned error %d getting batch summary", status))
			}

			dataResp := api.Resp.Payload.Data.Resp

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			headers := []string{"Column", "Distinct Count", "Null Count"}
			rows := make([][]string, 0, len(dataResp.ColumnSummaries))
			quietIds := make([]string, 0, len(dataResp.ColumnSummaries))

			for _, col := range dataResp.ColumnSummaries {
				rows = append(rows, []string{
					col.ColumnName,
					fmt.Sprintf("%d", col.DistinctCount),
					fmt.Sprintf("%d", col.NullCount),
				})
				quietIds = append(quietIds, col.ColumnName)
			}

			data := outfmt.Data{
				Headers: headers,
				Rows:    rows,
				QuietId: quietIds,
				JSON:    dataResp,
			}

			logger.Debug(c, "ingest-summary-complete", map[string]any{
				"dataset":   targetDataset,
				"table":     targetTable,
				"row_count": dataResp.RowCount,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier")
	cmd.Flags().StringVar(&storeIdFlag, "store-id", "1", "Target store ID filter (default: 1)")

	return cmd
}
