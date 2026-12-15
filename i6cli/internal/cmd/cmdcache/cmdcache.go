package cmdcache

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdcache/cmdwipe"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'cache' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "cache",
		Short: "Manage local SDK cache",
		Long:  `Inspect and wipe local SDK cache and versioned SQLite bundles.`,
	}

	cmd.AddCommand(cmdwipe.New(ctx))

	return cmd
}
