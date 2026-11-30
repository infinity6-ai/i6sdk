package cmdupdate

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/cmdcheck"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/cmddo"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'update' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "update",
		Short: "Check for and apply i6 CLI updates directly from the release CDN",
		Long: `Inspects the release manifest on sdk.lp.infinity6.ai and updates the running binary in-place.
Supports stable 'latest' and cutting-edge 'edge' channels.`,
	}

	cmd.AddCommand(cmdcheck.New(ctx))
	cmd.AddCommand(cmddo.New(ctx))

	return cmd
}
