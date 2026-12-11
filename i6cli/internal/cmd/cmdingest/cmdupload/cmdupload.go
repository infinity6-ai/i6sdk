package cmdupload

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/dustin/go-humanize"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/ui"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'upload' command under 'ingest'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag        string
		tableFlag          string
		partitionsFlags    []string
		partitionsJsonFlag string
		ingestIdOut        string
		dataFormatFlag     string
		workers            int
		timeout            time.Duration
	)

	cmd := &cobra.Command{
		Use:   "upload [<dataset>] <table> <files...>",
		Short: "Upload files to lake table in parallel with progress bar",
		Long: `Concurrently uploads local files or glob patterns to a lake table using presigned PUT URLs.
Renders an interactive terminal progress bar to stderr with non-interactive fallback.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.MinimumNArgs(1),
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
			var filePatterns []string

			if tableFlag != "" {
				targetTable = tableFlag
				if datasetFlag != "" {
					targetDataset = datasetFlag
					filePatterns = args
				} else {
					ds, err := cliconfig.ResolveDataset("", cfg, c)
					if err == nil && ds != "" {
						targetDataset = ds
						filePatterns = args
					} else if len(args) > 1 {
						targetDataset = args[0]
						filePatterns = args[1:]
					} else {
						return exitcode.New(exitcode.Usage, "dataset and at least one file are required")
					}
				}
			} else {
				if datasetFlag != "" {
					targetDataset = datasetFlag
					if len(args) < 2 {
						return exitcode.New(exitcode.Usage, "table and at least one file required: 'i6 ingest upload <table> <files...>'")
					}
					targetTable = args[0]
					filePatterns = args[1:]
				} else {
					if len(args) >= 3 {
						targetDataset = args[0]
						targetTable = args[1]
						filePatterns = args[2:]
					} else if len(args) >= 2 {
						ds, err := cliconfig.ResolveDataset("", cfg, c)
						if err == nil && ds != "" {
							targetDataset = ds
							targetTable = args[0]
							filePatterns = args[1:]
						} else {
							return exitcode.New(exitcode.Usage, "dataset, table, and at least one file required: 'i6 ingest upload <dataset> <table> <files...>'")
						}
					} else {
						return exitcode.New(exitcode.Usage, "table and at least one file required: 'i6 ingest upload <table> <files...>'")
					}
				}
			}

			if targetDataset == "" {
				ds, err := cliconfig.ResolveDataset("", cfg, c)
				if err != nil {
					return err
				}
				targetDataset = ds
			}

			if len(filePatterns) == 0 {
				return exitcode.New(exitcode.Usage, "at least one file path or glob pattern is required")
			}

			var matchedFiles []string
			for _, pattern := range filePatterns {
				matches, err := filepath.Glob(pattern)
				if err == nil && len(matches) > 0 {
					matchedFiles = append(matchedFiles, matches...)
				} else {
					matchedFiles = append(matchedFiles, pattern)
				}
			}

			var ingestFormat ingest.Format
			if dataFormatFlag != "" {
				switch strings.ToLower(dataFormatFlag) {
				case string(ingest.FormatJsonl):
					ingestFormat = ingest.FormatJsonl
				case string(ingest.FormatJsonlGzip):
					ingestFormat = ingest.FormatJsonlGzip
				default:
					return exitcode.New(exitcode.Usage, fmt.Sprintf("unsupported --data-format %q: expected 'jsonl' or 'jsonlgz'", dataFormatFlag))
				}
			} else {
				for _, path := range matchedFiles {
					fmtForFile, err := detectFileFormat(path)
					if err != nil {
						return exitcode.Wrap(exitcode.Usage, err)
					}
					if ingestFormat == "" {
						ingestFormat = fmtForFile
					} else if ingestFormat != fmtForFile {
						return exitcode.New(exitcode.Usage, fmt.Sprintf("conflicting data formats detected in batch (%s vs %s): use --data-format or upload files separately", ingestFormat, fmtForFile))
					}
				}
			}

			var streams []ingest.StreamItem
			var totalBytes int64
			for _, path := range matchedFiles {
				stream, err := ingest.FromFile(path)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to open file %q: %w", path, err))
				}
				streams = append(streams, stream)
				totalBytes += stream.Size
			}

			partitionsMap, err := clipartitions.Resolve(partitionsFlags, partitionsJsonFlag)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, err)
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			progressFlag, _ := cmd.Flags().GetString("progress")
			progressMode := ui.ResolveProgressMode(progressFlag, cmd.ErrOrStderr())

			bar := ui.NewProgressBar(ui.ProgressBarOptions{
				Writer:  cmd.ErrOrStderr(),
				Mode:    progressMode,
				Context: c,
				OnLog: func(ctx context.Context, prog ingest.UploadProgress) {
					params := map[string]any{
						"percent":           fmt.Sprintf("%.1f%%", prog.Percent),
						"loaded_bytes":      prog.Loaded,
						"total_bytes":       prog.Total,
						"completed_streams": prog.CompletedStreams,
						"total_streams":     prog.TotalStreams,
					}
					if prog.IngestId != "" {
						params["ingest_id"] = prog.IngestId
					}
					logger.Info(ctx, "ingest-progress", params)
				},
			})
			opts := ingest.UploadOptions{
				Dataset:    targetDataset,
				Table:      targetTable,
				Partitions: partitionsMap,
				Format:     ingestFormat,
				Streams:    streams,
				Workers:    workers,
				Timeout:    timeout,
				OnProgress: bar.Update,
			}

			res, err := cli.Ingest().Upload(c, opts)
			bar.Finish()
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("upload failed: %w", err))
			}

			if ingestIdOut != "" {
				if ingestIdOut == "-" {
					fmt.Fprintln(cmd.OutOrStdout(), res.IngestId)
					return nil
				}
				if err := os.MkdirAll(filepath.Dir(ingestIdOut), 0755); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to create directory for --ingest-id-out: %w", err))
				}
				if err := os.WriteFile(ingestIdOut, []byte(res.IngestId+"\n"), 0644); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to write --ingest-id-out file %q: %w", ingestIdOut, err))
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Ingest ID", res.IngestId},
					{"Dataset", targetDataset},
					{"Table", targetTable},
					{"Files Uploaded", fmt.Sprintf("%d", res.Count)},
					{"Total Size", humanize.Bytes(uint64(totalBytes))},
				},
				QuietId: []string{res.IngestId},
				Raw:     res.IngestId,
				JSON: map[string]any{
					"ingest_id":      res.IngestId,
					"dataset":        targetDataset,
					"table":          targetTable,
					"files_uploaded": res.Count,
					"total_bytes":    totalBytes,
				},
			}

			logger.Debug(c, "ingest-upload-complete", map[string]any{
				"ingest_id": res.IngestId,
				"count":     res.Count,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier")
	cmd.Flags().StringVar(&tableFlag, "table", "", "Target table name")
	cmd.Flags().StringArrayVar(&partitionsFlags, "partitions", nil, "Partition 'k=v&x=y' pairs (repeatable, or I6_CLI_PARTITIONS)")
	cmd.Flags().StringVar(&partitionsJsonFlag, "partitions-json", "", "Partition key-values as JSON string or @filepath")
	cmd.Flags().StringVar(&ingestIdOut, "ingest-id-out", "", "File path to write the assigned Ingest ID (or '-' for raw stdout)")
	cmd.Flags().StringVar(&dataFormatFlag, "data-format", "", "Ingestion data format (jsonl, jsonlgz). If omitted, inferred from file extension")
	cmd.Flags().IntVar(&workers, "workers", 4, "Number of concurrent upload workers")
	cmd.Flags().DurationVar(&timeout, "timeout", 10*time.Minute, "Upload timeout duration")

	return cmd
}

func detectFileFormat(path string) (ingest.Format, error) {
	lower := strings.ToLower(path)
	if strings.HasSuffix(lower, ".jsonl.gz") || strings.HasSuffix(lower, ".ndjson.gz") || strings.HasSuffix(lower, ".json.gz") || strings.HasSuffix(lower, ".gz") || strings.HasSuffix(lower, ".gzip") || strings.HasSuffix(lower, ".jsonlgz") {
		return ingest.FormatJsonlGzip, nil
	}
	if strings.HasSuffix(lower, ".jsonl") || strings.HasSuffix(lower, ".ndjson") || strings.HasSuffix(lower, ".json") {
		return ingest.FormatJsonl, nil
	}
	return "", fmt.Errorf("unable to detect data format from file %q: use --data-format flag (jsonl or jsonlgz)", path)
}
