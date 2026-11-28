package cmdstart

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apipipez/pipezstartbatchingest"
	"github.com/infinity6-ai/i6sdk/apipipez/pipezstartmain"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'start' command under 'i6 pipe'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "start",
		Short: "Start pipeline executions",
		Long:  `Trigger batch ingestion or main pipeline executions.`,
	}

	cmd.AddCommand(newStartBatchIngestCmd(ctx))
	cmd.AddCommand(newStartMainCmd(ctx))

	return cmd
}

func newStartBatchIngestCmd(ctx context.Context) *cobra.Command {
	var (
		datasetFlag  string
		tableFlag    string
		ingestIdFlag string
		pipeIdOut    string
	)

	cmd := &cobra.Command{
		Use:   "batch-ingest [<dataset>]",
		Short: "Start batch ingestion processing pipeline",
		Long:  `Triggers execution of the batch ingestion pipeline for a given table and ingest ID.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			targetDataset := datasetFlag
			if len(args) > 0 && args[0] != "" {
				targetDataset = args[0]
			}
			targetDataset, err = cliconfig.ResolveDataset(targetDataset, cfg, c)
			if err != nil {
				return err
			}

			if tableFlag == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("--table is required"))
			}
			if ingestIdFlag == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("--ingest-id is required"))
			}

			var ds lakedsz.Dataset
			if err := checked.Set(&ds, targetDataset); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid dataset name %q: %w", targetDataset, err))
			}

			var tb laketbnamez.TableName
			if err := checked.Set(&tb, tableFlag); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid table name %q: %w", tableFlag, err))
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			api := &pipezstartbatchingest.Api{
				Req: &pipezstartbatchingest.Req{
					Params: &pipezstartbatchingest.Params{
						Dataset: ds,
					},
					Payload: &pipezstartbatchingest.Payload{
						IngestId: ingestIdFlag,
						Table:    tb,
					},
				},
			}

			code, err := cli.Apis().PipezStartRelevanceFashionRelevanceFashionBatchIngest(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to start batch ingestion pipeline: %w", err))
			}

			pipeId := ""
			if api.Resp != nil && api.Resp.Payload != nil {
				pipeId = api.Resp.Payload.Id
			}

			if pipeIdOut != "" {
				if pipeIdOut == "-" {
					fmt.Fprintln(cmd.OutOrStdout(), pipeId)
					return nil
				}
				if err := os.MkdirAll(filepath.Dir(pipeIdOut), 0755); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to create directory for --pipe-id-out: %w", err))
				}
				if err := os.WriteFile(pipeIdOut, []byte(pipeId+"\n"), 0644); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to write --pipe-id-out file %q: %w", pipeIdOut, err))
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
					{"Pipeline ID", pipeId},
					{"Dataset", targetDataset},
					{"Type", "batch-ingest"},
					{"Table", tableFlag},
					{"Ingest ID", ingestIdFlag},
				},
				QuietId: []string{pipeId},
				Raw:     pipeId,
				JSON: map[string]any{
					"pipeline_id": pipeId,
					"dataset":     targetDataset,
					"type":        "batch-ingest",
					"table":       tableFlag,
					"ingest_id":   ingestIdFlag,
				},
			}

			logger.Info(c, "pipe-start-batch-ingest-complete", map[string]any{
				"dataset":     targetDataset,
				"pipeline_id": pipeId,
				"table":       tableFlag,
				"ingest_id":   ingestIdFlag,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	cmd.Flags().StringVar(&tableFlag, "table", "", "Lake table that received the batch (required)")
	cmd.Flags().StringVar(&ingestIdFlag, "ingest-id", "", "Batch ingestion identifier (required)")
	cmd.Flags().StringVar(&pipeIdOut, "pipe-id-out", "", "File path to write the assigned Pipeline ID (or '-' for raw stdout)")

	return cmd
}

func newStartMainCmd(ctx context.Context) *cobra.Command {
	var (
		datasetFlag string
		pipeIdOut   string
	)

	cmd := &cobra.Command{
		Use:   "main [<dataset>]",
		Short: "Start main pipeline execution",
		Long:  `Triggers execution of the main analytical and ML training pipeline.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			targetDataset := datasetFlag
			if len(args) > 0 && args[0] != "" {
				targetDataset = args[0]
			}
			targetDataset, err = cliconfig.ResolveDataset(targetDataset, cfg, c)
			if err != nil {
				return err
			}

			var ds lakedsz.Dataset
			if err := checked.Set(&ds, targetDataset); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid dataset name %q: %w", targetDataset, err))
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			api := &pipezstartmain.Api{
				Req: &pipezstartmain.Req{
					Params: &pipezstartmain.Params{
						Dataset: ds,
					},
				},
			}

			code, err := cli.Apis().PipezStartRelevanceFashionRelevanceFashionMain(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to start main pipeline: %w", err))
			}

			pipeId := ""
			if api.Resp != nil && api.Resp.Payload != nil {
				pipeId = api.Resp.Payload.Id
			}

			if pipeIdOut != "" {
				if pipeIdOut == "-" {
					fmt.Fprintln(cmd.OutOrStdout(), pipeId)
					return nil
				}
				if err := os.MkdirAll(filepath.Dir(pipeIdOut), 0755); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to create directory for --pipe-id-out: %w", err))
				}
				if err := os.WriteFile(pipeIdOut, []byte(pipeId+"\n"), 0644); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to write --pipe-id-out file %q: %w", pipeIdOut, err))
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
					{"Pipeline ID", pipeId},
					{"Dataset", targetDataset},
					{"Type", "main"},
				},
				QuietId: []string{pipeId},
				Raw:     pipeId,
				JSON: map[string]any{
					"pipeline_id": pipeId,
					"dataset":     targetDataset,
					"type":        "main",
				},
			}

			logger.Info(c, "pipe-start-main-complete", map[string]any{
				"dataset":     targetDataset,
				"pipeline_id": pipeId,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	cmd.Flags().StringVar(&pipeIdOut, "pipe-id-out", "", "File path to write the assigned Pipeline ID (or '-' for raw stdout)")

	return cmd
}
