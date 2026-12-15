package cmdwipe

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'wipe' command under 'cache'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "wipe",
		Short: "Wipe all local cached SQLite bundles and assets",
		Long:  `Wipes all cached data and versioned SQLite bundles from the local cache directory.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			cachePath := cli.Cache().Path()

			if err := cli.Cache().Wipe(c); err != nil {
				return fmt.Errorf("failed to wipe cache: %w", err)
			}

			logger.Info(c, "cache-wiped", map[string]any{
				"profile": profile,
				"path":    cachePath,
			})

			if cachePath != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Successfully wiped local cache at %s\n", cachePath)
			} else {
				fmt.Fprintln(cmd.OutOrStdout(), "Successfully wiped local cache")
			}
			return nil
		},
	}

	return cmd
}
