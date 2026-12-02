package cmdsample

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/spf13/cobra"
)

func resolveFuncGroup(id string) string {
	clean := strings.TrimPrefix(id, "product-")
	parts := strings.Split(clean, "-")
	if len(parts) > 0 && parts[0] != "" {
		return parts[0]
	}
	return "relevance"
}

func findFunc(id string) (sdkfuncz.Func, error) {
	if strings.Contains(id, "/") {
		parts := strings.SplitN(id, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, fn := range apicollectionz.Funcs() {
			if fn == nil {
				continue
			}
			spec := fn.SdkFuncSpec()
			if resolveFuncGroup(spec.Id) == grp {
				cleanAction := strings.TrimPrefix(strings.TrimPrefix(spec.Id, "product-"), grp+"-")
				if strings.EqualFold(spec.Id, action) ||
					strings.EqualFold(cleanAction, action) ||
					strings.HasSuffix(strings.ToLower(spec.Id), action) {
					return fn, nil
				}
			}
		}
	}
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
