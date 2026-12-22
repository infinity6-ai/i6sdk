package cmdstatecache

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdstatecache/cmdgetsqlite"
	"github.com/spf13/cobra"
)

// New constructs the 'statecache' command group.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "statecache",
		Short: "Manage and query state cache SQLite databases",
		Long:  `Retrieve, cache, export, and query state cache SQLite databases for datasets and stores.`,
	}

	cmd.AddCommand(cmdgetsqlite.New(ctx))

	return cmd
}
