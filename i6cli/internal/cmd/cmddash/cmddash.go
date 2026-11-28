package cmddash

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash/cmdquery"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'dash' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "dash",
		Short: "Query analytical SQLite dashboard bundles",
		Long:  `Download, cache, and execute pre-aggregated analytical queries from dashboard SQLite bundles.`,
	}

	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmdquery.New(ctx))

	return cmd
}
