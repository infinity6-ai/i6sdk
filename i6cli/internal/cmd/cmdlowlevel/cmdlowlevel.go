package cmdlowlevel

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdcache"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdstatecache"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'lowlevel' command group.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "lowlevel",
		Short: "[LOWLEVEL] Access low-level engines and tools (No backwards compatibility guarantee)",
		Long: `[LOWLEVEL] Access low-level engines and internal operational tools.

LOWLEVEL DISCLAIMER:
Commands under 'lowlevel' are fully functional and supported, but carry
NO BACKWARDS COMPATIBILITY GUARANTEES. Parameters, output formats, and
engine contracts may change across minor and patch releases without notice.`,
	}

	cmd.AddCommand(cmdinfer.New(ctx))
	cmd.AddCommand(cmddash.New(ctx))
	cmd.AddCommand(cmdcache.New(ctx))
	cmd.AddCommand(cmdstatecache.New(ctx))

	return cmd
}
