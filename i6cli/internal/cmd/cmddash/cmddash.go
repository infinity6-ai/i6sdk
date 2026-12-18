package cmddash

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash/cmdquery"
	"github.com/spf13/cobra"
)

// New constructs the 'dash' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "dash",
		Short: "[LOWLEVEL] Query analytical SQLite dashboard bundles (No backwards compatibility guarantee)",
		Long: `[LOWLEVEL] Download, cache, and execute pre-aggregated analytical queries from dashboard SQLite bundles.

DISCLAIMER: This is a low-level engine command with no backwards compatibility guarantee.
Query parameters, analytical tables, and local bundle layouts may change across minor or patch releases without notice.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmdquery.New(ctx))

	return cmd
}
