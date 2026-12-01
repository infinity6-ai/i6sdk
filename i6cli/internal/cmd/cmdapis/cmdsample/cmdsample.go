package cmdsample

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/spf13/cobra"
)

func findApi(id string) (apiz.Api, error) {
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
	var compact bool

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

			var b []byte
			if compact {
				b, err = json.Marshal(sample)
			} else {
				b, err = json.MarshalIndent(sample, "", "  ")
			}
			if err != nil {
				return err
			}

			cmd.Println(string(b))
			return nil
		},
	}

	cmd.Flags().BoolVarP(&compact, "compact", "c", false, "Output compact JSON without indentation")

	return cmd
}
