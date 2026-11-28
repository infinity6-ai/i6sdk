package cmdpipe

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdget"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdscheduler"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdstart"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'pipe' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "pipe",
		Short: "Manage and orchestrate data processing pipelines",
		Long:  `Inspect pipeline execution states, trigger ingestion/main runs, and manage recurring schedulers.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmdget.New(ctx))
	cmd.AddCommand(cmdstart.New(ctx))
	cmd.AddCommand(cmdscheduler.New(ctx))

	return cmd
}
