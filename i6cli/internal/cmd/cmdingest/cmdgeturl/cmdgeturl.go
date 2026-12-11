package cmdgeturl

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'get-url' command under 'ingest'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag    string
		partitionsFlag string
		dataFormatFlag string
		amount         int
	)

	cmd := &cobra.Command{
		Use:           "get-url [<dataset>] <table>",
		Short:         "Generate signed PUT upload URLs for lake tables",
		Long:          `Requests presigned PUT upload URLs from the ingestion service for uploading batch files.`,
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

			partitionsMap := make(map[string]string)
			if partitionsFlag != "" {
				for _, part := range strings.Split(partitionsFlag, ",") {
					kv := strings.SplitN(strings.TrimSpace(part), "=", 2)
					if len(kv) == 2 {
						partitionsMap[strings.TrimSpace(kv[0])] = strings.TrimSpace(kv[1])
					}
				}
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			ingestFormat := ingest.FormatJsonlGzip
			if dataFormatFlag != "" {
				switch strings.ToLower(dataFormatFlag) {
				case string(ingest.FormatJsonl):
					ingestFormat = ingest.FormatJsonl
				case string(ingest.FormatJsonlGzip):
					ingestFormat = ingest.FormatJsonlGzip
				default:
					return exitcode.New(exitcode.Usage, fmt.Sprintf("unsupported --data-format %q: expected 'jsonl' or 'jsonlgz'", dataFormatFlag))
				}
			}

			res, err := cli.Ingest().GetUrl(c, targetDataset, targetTable, partitionsMap, amount, ingestFormat)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to get upload URLs: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			rows := [][]string{
				{"Ingest ID", res.IngestId},
				{"Dataset", targetDataset},
				{"Table", targetTable},
				{"URL Count", fmt.Sprintf("%d", len(res.Urls))},
			}
			for i, u := range res.Urls {
				rows = append(rows, []string{fmt.Sprintf("URL #%d", i+1), u})
			}

			rawUrls := strings.Join(res.Urls, "\n")

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows:    rows,
				QuietId: []string{res.IngestId},
				Raw:     rawUrls,
				JSON:    res,
			}

			logger.Debug(c, "ingest-get-url-success", map[string]any{
				"ingest_id": res.IngestId,
				"count":     len(res.Urls),
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier")
	cmd.Flags().StringVar(&partitionsFlag, "partitions", "", "Partition key=value pairs (comma-separated)")
	cmd.Flags().StringVar(&dataFormatFlag, "data-format", string(ingest.FormatJsonlGzip), "Data format for upload URLs (jsonl, jsonlgz)")
	cmd.Flags().IntVar(&amount, "amount", 1, "Number of signed upload URLs to generate")

	return cmd
}
