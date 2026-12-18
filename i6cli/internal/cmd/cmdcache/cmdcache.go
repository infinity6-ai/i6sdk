package cmdcache

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdcache/cmdwipe"
	"github.com/spf13/cobra"
)

// New constructs the 'cache' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "cache",
		Short: "[LOWLEVEL] Manage local SDK cache and versioned storage (No backwards compatibility guarantee)",
		Long: `[LOWLEVEL] Inspect and wipe local SDK cache and versioned SQLite bundles.

DISCLAIMER: This is a low-level engine command with no backwards compatibility guarantee.
Filesystem layouts and cache structures may change across minor or patch releases without notice.`,
	}

	cmd.AddCommand(cmdwipe.New(ctx))

	return cmd
}
