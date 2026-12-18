package cmdwipe

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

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
		Short: "Unconditionally wipe all local cached SQLite bundles across all datasets",
		Long: `Unconditionally wipes the entire local cache directory for the profile,
removing all cached assets, models, and SQLite bundles across all datasets.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)

			cacheDir, err := cliconfig.ResolveCacheDir(profile, c)
			if err != nil {
				return err
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			if err := cli.Lowlevel().Cache().Wipe(c); err != nil {
				return fmt.Errorf("failed to wipe cache: %w", err)
			}

			// Cleanly remove all entries within the root profile cache directory (wiping sdkgo, sdkpy, etc.)
			entries, _ := os.ReadDir(cacheDir)
			for _, entry := range entries {
				_ = os.RemoveAll(filepath.Join(cacheDir, entry.Name()))
			}

			logger.Info(c, "cache-wiped", map[string]any{
				"profile": profile,
				"path":    cacheDir,
			})

			if cacheDir != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Successfully wiped local cache at %s\n", cacheDir)
			} else {
				fmt.Fprintln(cmd.OutOrStdout(), "Successfully wiped local cache")
			}
			return nil
		},
	}

	return cmd
}
