package cmdsample

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/spf13/cobra"
)

func findFunc(id string) (sdkfuncz.Func, error) {
	for _, fn := range apicollectionz.Funcs() {
		if strings.EqualFold(fn.SdkFuncSpec().Id, id) {
			return fn, nil
		}
	}
	for _, fn := range apicollectionz.Funcs() {
		if strings.HasSuffix(strings.ToLower(fn.SdkFuncSpec().Id), strings.ToLower(id)) {
			return fn, nil
		}
	}
	return nil, fmt.Errorf("function %q not found", id)
}

// New constructs the 'sample' command under 'i6 funcs'.
func New(ctx context.Context) *cobra.Command {
	var compact bool

	cmd := &cobra.Command{
		Use:   "sample <func-id>",
		Short: "Output a raw JSON sample request for an SDK function",
		Long:  `Outputs a zero-value JSON request template suitable for piping into function runs.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			funcId := args[0]
			fn, err := findFunc(funcId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			sample := apicollectionz.Sample(fn)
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
