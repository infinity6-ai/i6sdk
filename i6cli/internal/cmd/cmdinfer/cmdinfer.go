package cmdinfer

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdmetadata"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdrun"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'infer' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "infer",
		Short: "Execute model inference and inspect tensor metadata",
		Long:  `Run interactive machine learning recommendation scoring pipelines and inspect tensor metadata.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmdmetadata.New(ctx))
	cmd.AddCommand(cmdrun.New(ctx))

	return cmd
}
