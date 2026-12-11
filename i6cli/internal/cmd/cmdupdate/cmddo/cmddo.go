package cmddo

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

// New constructs the 'do' command under 'i6 update'.
func New(ctx context.Context) *cobra.Command {
	var (
		targetVersionFlag string
		forceFlag         bool
	)

	cmd := &cobra.Command{
		Use:   "do",
		Short: "Download and install the latest i6 CLI update in-place",
		Long: `Downloads the release package from the CDN for the current operating system and architecture,
verifies cryptographic SHA256 integrity, and performs an atomic in-place binary swap.`,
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
			if !updateengine.IsUpdateAvailable(currentVersion, manifest, channel) && !forceFlag {
				cmd.Printf("i6 CLI is already up to date (%s on channel %s).\n", currentVersion, channel)
				return nil
			}

			targetKey := updateengine.TargetKey()
			asset, ok := manifest.Targets[targetKey]
			if !ok {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("no release artifact available for platform %s on channel %s", targetKey, channel))
			}

			cmd.Printf("Downloading %s (%s, channel %s)...\n", asset.Archive, manifest.Version, channel)
			archiveBytes, err := updateengine.DownloadAndVerify(c, channel, asset)
			if err != nil {
				return exitcode.Wrap(exitcode.General, err)
			}

			cmd.Printf("Extracting binary...\n")
			binaryBytes, err := updateengine.ExtractBinary(archiveBytes, asset.Archive)
			if err != nil {
				return exitcode.Wrap(exitcode.General, err)
			}

			cmd.Printf("Applying update...\n")
			installedPath, err := updateengine.ApplyUpdate(binaryBytes)
			if err != nil {
				return exitcode.Wrap(exitcode.General, err)
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Status", "success"},
					{"Previous Version", currentVersion},
					{"Installed Version", manifest.Version},
					{"Channel", channel},
					{"Binary Path", installedPath},
				},
				JSON: map[string]any{
					"status":            "success",
					"previous_version":  currentVersion,
					"installed_version": manifest.Version,
					"channel":           channel,
					"binary_path":       installedPath,
				},
			}

			cmd.Printf("Successfully updated i6 CLI to %s at %s!\n", manifest.Version, installedPath)
			if format == outfmt.FormatJSON {
				return outfmt.Render(cmd.OutOrStdout(), format, data)
			}
			return nil
		},
	}

	cmd.Flags().StringVar(&targetVersionFlag, "target-version", "", "Target channel or version (latest|edge)")
	cmd.Flags().BoolVarP(&forceFlag, "force", "f", false, "Force re-installation even if already at the target version")

	return cmd
}
