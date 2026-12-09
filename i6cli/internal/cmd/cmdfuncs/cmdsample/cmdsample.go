package cmdsample

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

func findFunc(id string) (sdkfuncz.Func, error) {
	if strings.Contains(id, "/") {
		parts := strings.SplitN(id, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, fn := range sdkspecz.Funcs() {
			if fn == nil {
				continue
			}
			spec := fn.SdkFuncSpec()
			if sdkspecz.FuncGroup(spec.Id) == grp {
				cleanAction := strings.TrimPrefix(strings.TrimPrefix(spec.Id, "product-"), grp+"-")
				if strings.EqualFold(spec.Id, action) ||
					strings.EqualFold(cleanAction, action) ||
					strings.HasSuffix(strings.ToLower(spec.Id), action) {
					return fn, nil
				}
			}
		}
	}
	for _, fn := range sdkspecz.Funcs() {
		if strings.EqualFold(fn.SdkFuncSpec().Id, id) {
			return fn, nil
		}
	}
	for _, fn := range sdkspecz.Funcs() {
		if strings.HasSuffix(strings.ToLower(fn.SdkFuncSpec().Id), strings.ToLower(id)) {
			return fn, nil
		}
	}
	return nil, fmt.Errorf("function %q not found", id)
}

// New constructs the 'sample' command under 'i6 funcs'.
func New(ctx context.Context) *cobra.Command {
	return NewSampleCmd(ctx, "")
}

// NewSampleCmd constructs the 'sample' command optionally pre-bound to a specific function ID.
func NewSampleCmd(ctx context.Context, defaultFuncId string) *cobra.Command {
	useStr := "sample <func-id>"
	if defaultFuncId != "" {
		useStr = "sample"
	}

	cmd := &cobra.Command{
		Use:           useStr,
		Short:         "Output a raw JSON sample request for an SDK function",
		Long:          `Outputs a zero-value JSON request template suitable for piping into function runs.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			funcId := defaultFuncId
			if len(args) > 0 {
				funcId = args[0]
			}
			if funcId == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("function id is required"))
			}

			fn, err := findFunc(funcId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			sample := sdkspecz.Sample(fn)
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
