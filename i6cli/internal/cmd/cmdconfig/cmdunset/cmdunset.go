package cmdunset

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'unset' command under 'config'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "unset <key>",
		Short: "Unset a profile configuration setting in config.json",
		Long: `Clears a configuration property in the active profile's config.json.

Supported keys:
  - box: Clears custom service endpoint URLs so they fall back to default
  - default_dataset (or dataset): Clears default dataset identifier
  - userz_url (or userz): Clears custom userz endpoint URL
  - decsuite_url (or decsuite): Clears custom decsuite endpoint URL
  - tfinfer_url (or tfinfer): Clears custom tfinfer endpoint URL`,
		Args: cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			key := strings.ToLower(strings.TrimSpace(args[0]))

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)

			if err := cliconfig.UnsetConfigKey(profile, key, c); err != nil {
				return err
			}

			logger.Info(c, "config-unset", map[string]any{
				"profile": profile,
				"key":     key,
			})

			fmt.Fprintf(cmd.OutOrStdout(), "Unset %s (profile: %s)\n", key, profile)
			return nil
		},
	}

	return cmd
}
