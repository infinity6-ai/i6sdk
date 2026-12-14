package cmddescribe

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clifuncs"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'describe' command under 'i6 funcs'.
func New(ctx context.Context) *cobra.Command {
	return NewDescribeCmd(ctx, "")
}

// NewDescribeCmd constructs the 'describe' command optionally pre-bound to a specific function ID.
func NewDescribeCmd(ctx context.Context, defaultFuncId string) *cobra.Command {
	useStr := "describe <func-id>"
	if defaultFuncId != "" {
		useStr = "describe"
	}

	cmd := &cobra.Command{
		Use:           useStr,
		Short:         "Describe a universal SDK function and its schemas",
		Long:          `Introspects the parameters, partition schemas, and output definitions of a registered SDK function.`,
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

			fn, err := clifuncs.Resolve(funcId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			summary := fn.Summary
			desc := ""
			if fn.Kind == clifuncs.KindLegacy {
				if leg, ok := fn.Raw.(sdkfuncz.Func); ok {
					if sp := leg.SdkFuncSpec(); sp.Desc != nil {
						if d := sp.Desc(); d != nil {
							summary = d.Summary
							desc = d.Markdown
						}
					}
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			rows := [][]string{
				{"ID", fn.Id},
				{"Type", fn.Type},
				{"Version", fn.Version},
				{"Summary", summary},
				{"Description", desc},
			}
			if fn.EventApi != "" {
				rows = append(rows, []string{"Event API", fn.EventApi})
			}

			jsonOut := map[string]any{
				"id":          fn.Id,
				"type":        fn.Type,
				"version":     fn.Version,
				"event_api":   fn.EventApi,
				"summary":     summary,
				"description": desc,
			}

			input, partitions, _, _, output := fn.DataRefs()
			if input != nil {
				jsonOut["schema_input"] = input
			}
			if partitions != nil {
				jsonOut["schema_partitions"] = partitions
			}
			if output != nil {
				jsonOut["schema_output"] = output
			}

			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			parser := forgesdkfunc.New(forgejsschema.NewSdk())
			var parsed *forgesdkfunc.SdkFunc
			switch fn.Kind {
			case clifuncs.KindDash:
				parsed = parser.ParseDashFunc(c, fn.Raw.(dashfuncz.DashFunc))
			case clifuncs.KindInfer:
				parsed = parser.ParseInferFunc(c, fn.Raw.(inferfuncz.InferFunc))
			case clifuncs.KindLegacy:
				parsed = parser.ParseSdkFunc(c, fn.Raw.(sdkfuncz.Func))
			}

			if parsed != nil {
				var jsdoc strings.Builder
				jsdoc.WriteString("/**\n")
				if summary != "" {
					jsdoc.WriteString(fmt.Sprintf(" * %s\n", summary))
				}
				if desc != "" && desc != summary {
					jsdoc.WriteString(" *\n")
					for _, line := range strings.Split(desc, "\n") {
						jsdoc.WriteString(fmt.Sprintf(" * %s\n", line))
					}
				}
				jsdoc.WriteString(" *\n")
				camelId := parsed.Spec.CamelId
				hasReqVal := parsed.Req.Input.Head != nil || parsed.Req.Partitions.Head != nil
				if hasReqVal {
					jsdoc.WriteString(fmt.Sprintf(" * @param {%sReq} req\n", camelId))
				}
				jsdoc.WriteString(fmt.Sprintf(" * @returns {Promise<%sOutput>}\n", camelId))
				jsdoc.WriteString(" */\n\n")
				jsdoc.WriteString(schemamold.FormatTypedefs(&parsed.Typedefs))
				jsdocStr := strings.TrimSpace(jsdoc.String())

				rows = append(rows, []string{"JSDoc", "\n" + jsdocStr})
				jsonOut["jsdoc"] = jsdocStr
				jsonOut["typedefs"] = parsed.Typedefs.All()
			}

			sample := sdkspecz.Sample(fn.Raw)
			if sample != nil {
				sampleBytes, _ := json.MarshalIndent(sample, "", "  ")
				rows = append(rows, []string{"Sample Request", "\n" + string(sampleBytes)})
				jsonOut["sample"] = sample
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows:    rows,
				QuietId: []string{fn.Id},
				JSON:    jsonOut,
			}

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	return cmd
}
