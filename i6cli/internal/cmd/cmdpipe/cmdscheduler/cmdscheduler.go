package cmdscheduler

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apipipez/scheduleractivatebatchingest"
	"github.com/infinity6-ai/i6sdk/apipipez/scheduleractivatemain"
	"github.com/infinity6-ai/i6sdk/apipipez/schedulerdeactivatebatchingest"
	"github.com/infinity6-ai/i6sdk/apipipez/schedulerdeactivatemain"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'scheduler' command under 'i6 pipe'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "scheduler",
		Short: "Manage recurring pipeline schedulers",
		Long:  `Activate or deactivate automated recurring pipeline schedulers.`,
	}

	cmd.AddCommand(newActivateCmd(ctx))
	cmd.AddCommand(newDeactivateCmd(ctx))

	return cmd
}

func newActivateCmd(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "activate",
		Short: "Activate pipeline schedulers",
		Long:  `Enable recurring automated executions for a pipeline.`,
	}

	cmd.AddCommand(newActivateBatchIngestCmd(ctx))
	cmd.AddCommand(newActivateMainCmd(ctx))

	return cmd
}

func newDeactivateCmd(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "deactivate",
		Short: "Deactivate pipeline schedulers",
		Long:  `Disable recurring automated executions for a pipeline.`,
	}

	cmd.AddCommand(newDeactivateBatchIngestCmd(ctx))
	cmd.AddCommand(newDeactivateMainCmd(ctx))

	return cmd
}

func newActivateBatchIngestCmd(ctx context.Context) *cobra.Command {
	var datasetFlag string

	cmd := &cobra.Command{
		Use:   "batch-ingest [<dataset>]",
		Short: "Activate recurring batch ingestion pipeline scheduler",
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

			api := &scheduleractivatebatchingest.Api{
				Req: &scheduleractivatebatchingest.Req{
					Params: &scheduleractivatebatchingest.ReqParams{
						Dataset: ds,
					},
				},
			}

			code, err := cli.Apis().PipezSchedulerActivateRelevanceFashionRelevanceFashionBatchIngest(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to activate batch ingestion scheduler: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Status", "activated"},
					{"Dataset", targetDataset},
					{"Pipeline", "relevance-fashion-batch-ingest"},
				},
				JSON: map[string]any{
					"status":   "activated",
					"dataset":  targetDataset,
					"pipeline": "relevance-fashion-batch-ingest",
				},
			}

			logger.Info(c, "scheduler-activate-batch-ingest-complete", map[string]any{
				"dataset": targetDataset,
				"status":  "activated",
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	return cmd
}

func newActivateMainCmd(ctx context.Context) *cobra.Command {
	var datasetFlag string

	cmd := &cobra.Command{
		Use:   "main [<dataset>]",
		Short: "Activate recurring main pipeline scheduler",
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

			api := &scheduleractivatemain.Api{
				Req: &scheduleractivatemain.Req{
					Params: &scheduleractivatemain.ReqParams{
						Dataset: ds,
					},
				},
			}

			code, err := cli.Apis().PipezSchedulerActivateRelevanceFashionRelevanceFashionMain(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to activate main scheduler: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Status", "activated"},
					{"Dataset", targetDataset},
					{"Pipeline", "relevance-fashion-main"},
				},
				JSON: map[string]any{
					"status":   "activated",
					"dataset":  targetDataset,
					"pipeline": "relevance-fashion-main",
				},
			}

			logger.Info(c, "scheduler-activate-main-complete", map[string]any{
				"dataset": targetDataset,
				"status":  "activated",
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	return cmd
}

func newDeactivateBatchIngestCmd(ctx context.Context) *cobra.Command {
	var datasetFlag string

	cmd := &cobra.Command{
		Use:   "batch-ingest [<dataset>]",
		Short: "Deactivate recurring batch ingestion pipeline scheduler",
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

			api := &schedulerdeactivatebatchingest.Api{
				Req: &schedulerdeactivatebatchingest.Req{
					Params: &schedulerdeactivatebatchingest.ReqParams{
						Dataset: ds,
					},
				},
			}

			code, err := cli.Apis().PipezSchedulerDeactivateRelevanceFashionRelevanceFashionBatchIngest(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to deactivate batch ingestion scheduler: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Status", "deactivated"},
					{"Dataset", targetDataset},
					{"Pipeline", "relevance-fashion-batch-ingest"},
				},
				JSON: map[string]any{
					"status":   "deactivated",
					"dataset":  targetDataset,
					"pipeline": "relevance-fashion-batch-ingest",
				},
			}

			logger.Info(c, "scheduler-deactivate-batch-ingest-complete", map[string]any{
				"dataset": targetDataset,
				"status":  "deactivated",
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	return cmd
}

func newDeactivateMainCmd(ctx context.Context) *cobra.Command {
	var datasetFlag string

	cmd := &cobra.Command{
		Use:   "main [<dataset>]",
		Short: "Deactivate recurring main pipeline scheduler",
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

			api := &schedulerdeactivatemain.Api{
				Req: &schedulerdeactivatemain.Req{
					Params: &schedulerdeactivatemain.ReqParams{
						Dataset: ds,
					},
				},
			}

			code, err := cli.Apis().PipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to deactivate main scheduler: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Status", "deactivated"},
					{"Dataset", targetDataset},
					{"Pipeline", "relevance-fashion-main"},
				},
				JSON: map[string]any{
					"status":   "deactivated",
					"dataset":  targetDataset,
					"pipeline": "relevance-fashion-main",
				},
			}

			logger.Info(c, "scheduler-deactivate-main-complete", map[string]any{
				"dataset": targetDataset,
				"status":  "deactivated",
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	return cmd
}
