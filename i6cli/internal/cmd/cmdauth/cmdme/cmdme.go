package cmdme

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'me' command under 'auth'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:     "me",
		Aliases: []string{"whoami"},
		Short:   "Display authenticated user profile metadata and identity",
		Long: `Fetches and displays identity information for the currently authenticated user
session (/api/userz/auth/me), including User ID, redacted email address, and linked providers.`,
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

			// Verify active human user session
			ut, err := cli.Tokens().GetUserToken(c)
			if err != nil || ut == nil || ut.UserAccessToken == "" {
				return exitcode.New(
					exitcode.Auth,
					fmt.Sprintf("no active user session found in profile %q: please authenticate via 'i6 auth login'", profile),
				)
			}

			meApi := &userapiauthme.Api{}
			status, err := cli.Apis().User().AuthMe(c, meApi)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(status), fmt.Errorf("failed to fetch user profile: %w", err))
			}
			if status >= 400 || meApi.Resp == nil || meApi.Resp.Payload == nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(status), fmt.Errorf("server returned status %d fetching user profile", status))
			}

			p := meApi.Resp.Payload

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			var createdStr string
			if p.CreatedAt > 0 {
				createdStr = time.UnixMilli(p.CreatedAt).Format(time.RFC3339)
			} else {
				createdStr = "-"
			}

			if p.Providers == nil {
				p.Providers = []string{} // Prevent null in JSON
			}
			provStr := strings.Join(p.Providers, ", ")
			if provStr == "" {
				provStr = "-"
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Profile", profile},
					{"User ID", p.UserId},
					{"Email (Redacted)", p.EmailRedacted},
					{"Providers", provStr},
					{"Created At", createdStr},
				},
				QuietId: []string{p.UserId},
				Raw:     p.UserId,
				JSON:    p,
			}

			logger.Debug(c, "auth-me", map[string]any{
				"user_id":        p.UserId,
				"email_redacted": p.EmailRedacted,
				"profile":        profile,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	return cmd
}

// NewWhoami constructs the top-level 'whoami' command alias.
func NewWhoami(ctx context.Context) *cobra.Command {
	cmd := New(ctx)
	cmd.Use = "whoami"
	cmd.Aliases = nil
	cmd.Short = "Display authenticated user profile (alias for 'i6 auth me')"
	cmd.Long = cmd.Long + "\n\n(This is a top-level alias for 'i6 auth me')"
	return cmd
}
