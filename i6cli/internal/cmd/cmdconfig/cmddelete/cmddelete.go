package cmddelete

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'delete' command under 'config'.
func New(ctx context.Context) *cobra.Command {
	var force bool

	cmd := &cobra.Command{
		Use:   "delete [profile]",
		Short: "Delete a local configuration profile directory",
		Long: `Deletes the entire configuration directory for the specified profile (including config.json and tokens.db).

To delete the default "main" profile, the -f/--force flag is required.`,
		Args: cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			var profile string
			if len(args) > 0 && strings.TrimSpace(args[0]) != "" {
				profile = strings.TrimSpace(args[0])
			} else {
				profileFlag, _ := cmd.Flags().GetString("profile")
				if strings.TrimSpace(profileFlag) != "" {
					profile = strings.TrimSpace(profileFlag)
				}
			}

			if profile == "" {
				return exitcode.New(
					exitcode.Usage,
					"profile argument or --profile flag is required",
				)
			}

			pDir, err := cliconfig.ResolveProfileDir(profile, c)
			if err != nil {
				return fmt.Errorf("failed to resolve profile directory: %w", err)
			}

			if err := cliconfig.DeleteProfile(profile, force, c); err != nil {
				return err
			}

			logger.Info(c, "config-delete", map[string]any{
				"profile": profile,
				"path":    pDir,
				"force":   force,
			})

			fmt.Fprintf(cmd.OutOrStdout(), "Deleted profile %q (%s)\n", profile, pDir)
			return nil
		},
	}

	cmd.Flags().BoolVarP(&force, "force", "f", false, "Force deletion of default profile")

	return cmd
}
