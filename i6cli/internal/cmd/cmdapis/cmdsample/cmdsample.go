package cmdsample

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/spf13/cobra"
)

func resolveGroup(id, path string) string {
	if strings.HasPrefix(id, "user-") || strings.HasPrefix(path, "/api/userz/") {
		return "user"
	}
	if strings.HasPrefix(id, "ingestz-") || strings.HasPrefix(path, "/api/ingest/") {
		return "ingest"
	}
	if strings.HasPrefix(id, "pipez-") || strings.HasPrefix(path, "/api/pipe/") {
		return "pipe"
	}
	if strings.HasPrefix(id, "tfz-") || strings.HasPrefix(path, "/api/model/") {
		return "tf"
	}
	return "dataset"
}

func findApi(id string) (apiz.Api, error) {
	if strings.Contains(id, "/") {
		parts := strings.SplitN(id, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, a := range apicollectionz.Apis() {
			spec := a.ApiSpec()
			if resolveGroup(spec.Id, spec.Path) == grp {
				if strings.EqualFold(spec.Id, action) ||
					strings.HasSuffix(strings.ToLower(spec.Id), action) ||
					strings.EqualFold(strings.TrimPrefix(strings.TrimPrefix(spec.Id, grp+"-"), "dsz-"), action) {
					return a, nil
				}
			}
		}
	}
	for _, a := range apicollectionz.Apis() {
		if strings.EqualFold(a.ApiSpec().Id, id) {
			return a, nil
		}
	}
	for _, a := range apicollectionz.Apis() {
		if strings.HasSuffix(strings.ToLower(a.ApiSpec().Id), strings.ToLower(id)) {
			return a, nil
		}
	}
	return nil, fmt.Errorf("api %q not found", id)
}

// New constructs the 'sample' command under 'i6 apis'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "sample <api-id>",
		Short: "Output a raw JSON sample request for an API endpoint",
		Long:  `Outputs a zero-value JSON request template suitable for piping into calls or inspecting parameters.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			apiId := args[0]
			api, err := findApi(apiId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			sample := apicollectionz.Sample(api)
			if sample == nil {
				sample = map[string]any{}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatJSON)
			if err != nil {
				return err
			}

			return outfmt.Render(cmd.OutOrStdout(), format, outfmt.Data{
				JSON: sample,
			})
		},
	}

	cmd.Flags().StringP("format", "f", "json", "Output format (json, jsonc)")

	return cmd
}
