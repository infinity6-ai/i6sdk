package cmdinfer

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdmetadata"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdrun"
	"github.com/spf13/cobra"
)

// New constructs the 'infer' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "infer",
		Short: "[LOWLEVEL] Execute model inference and inspect tensor metadata (No backwards compatibility guarantee)",
		Long: `[LOWLEVEL] Run machine learning recommendation scoring pipelines and inspect tensor metadata.

DISCLAIMER: This is a low-level engine command with no backwards compatibility guarantee.
Contracts and local bundle layouts may change across minor or patch releases without notice.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmdmetadata.New(ctx))
	cmd.AddCommand(cmdrun.New(ctx))

	return cmd
}
