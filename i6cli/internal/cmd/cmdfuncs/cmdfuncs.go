package cmdfuncs

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdcall"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmddescribe"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdsample"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'funcs' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "funcs",
		Short: "Dynamically inspect and execute universal SDK functions",
		Long:  `Dynamically introspect inputs, partitions, and output schemas of SDK functions and execute them with zero-codegen.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmddescribe.New(ctx))
	cmd.AddCommand(cmdcall.New(ctx))
	cmd.AddCommand(cmdsample.New(ctx))

	return cmd
}
