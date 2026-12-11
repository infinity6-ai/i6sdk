package cmdcheck

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/updateengine"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'check' command under 'i6 update'.
func New(ctx context.Context) *cobra.Command {
	var targetVersionFlag string

	cmd := &cobra.Command{
		Use:           "check",
		Short:         "Check for available i6 CLI updates without modifying files",
		Long:          `Queries the release CDN manifest to determine if a newer version of the CLI is available.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			channel := updateengine.ResolveChannel(targetVersionFlag)
			manifest, err := updateengine.FetchManifest(c, channel)
			if err != nil {
				return exitcode.Wrap(exitcode.General, err)
			}

			currentVersion := version.Version()
			isUpdateAvailable := updateengine.IsUpdateAvailable(currentVersion, manifest, channel)

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			statusStr := "up to date"
			if isUpdateAvailable {
				statusStr = fmt.Sprintf("update available (%s -> %s)", currentVersion, manifest.Version)
			}

			rows := [][]string{
				{"Current Version", currentVersion},
				{"Remote Version", manifest.Version},
				{"Channel", channel},
				{"Status", statusStr},
			}
			if manifest.Commit != "" {
				rows = append(rows, []string{"Remote Commit", manifest.Commit})
			}
			if manifest.Date != "" {
				rows = append(rows, []string{"Release Date", manifest.Date})
			}

			jsonOut := map[string]any{
				"current_version":  currentVersion,
				"remote_version":   manifest.Version,
				"channel":          channel,
				"update_available": isUpdateAvailable,
				"remote_commit":    manifest.Commit,
				"release_date":     manifest.Date,
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows:    rows,
				QuietId: []string{manifest.Version},
				JSON:    jsonOut,
			}

			if isUpdateAvailable && format == outfmt.FormatTable {
				cmd.Printf("An update is available for i6 CLI:\n")
			}

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&targetVersionFlag, "target-version", "", "Target channel or version (latest|edge)")

	return cmd
}
