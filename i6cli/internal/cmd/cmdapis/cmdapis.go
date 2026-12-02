package cmdapis

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdcall"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmddescribe"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdsample"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'apis' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "apis",
		Short: "Dynamically inspect and invoke registered platform RPC endpoints",
		Long:  `Catalog, introspect schema descriptors, and dynamically invoke any platform HTTP endpoint with automatic credential injection.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmddescribe.New(ctx))
	cmd.AddCommand(cmdcall.New(ctx))
	cmd.AddCommand(cmdsample.New(ctx))

	return cmd
}
