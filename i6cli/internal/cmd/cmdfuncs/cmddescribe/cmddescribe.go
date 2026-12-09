package cmddescribe

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func resolveFuncId(query string) (sdkfuncz.Func, error) {
	funcs := sdkspecz.Funcs()

	if strings.Contains(query, "/") {
		parts := strings.SplitN(query, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, fn := range funcs {
			id := fn.SdkFuncSpec().Id
			if sdkspecz.FuncGroup(id) == grp {
				cleanAction := strings.TrimPrefix(strings.TrimPrefix(id, "product-"), grp+"-")
				if strings.EqualFold(id, action) ||
					strings.EqualFold(cleanAction, action) ||
					strings.HasSuffix(strings.ToLower(id), action) {
					return fn, nil
				}
			}
		}
	}

	// 1. Exact match
	for _, fn := range funcs {
		if fn.SdkFuncSpec().Id == query {
			return fn, nil
		}
	}

	// 2. Suffix match (e.g. 'funnel' -> 'product-relevance-fashion-dash-funnel')
	var matches []sdkfuncz.Func
	for _, fn := range funcs {
		if strings.HasSuffix(fn.SdkFuncSpec().Id, query) {
			matches = append(matches, fn)
		}
	}
	if len(matches) == 1 {
		return matches[0], nil
	}
	if len(matches) > 1 {
		var ids []string
		for _, m := range matches {
			ids = append(ids, m.SdkFuncSpec().Id)
		}
		return nil, fmt.Errorf("ambiguous function alias %q, matches: %s", query, strings.Join(ids, ", "))
	}

	return nil, fmt.Errorf("function %q not found", query)
}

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

			fn, err := resolveFuncId(funcId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			spec := fn.SdkFuncSpec()
			refs := fn.SdkFuncDataRefs()

			summary := ""
			desc := ""
			if spec.Desc != nil {
				if d := spec.Desc(); d != nil {
					summary = d.Summary
					desc = d.Markdown
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			rows := [][]string{
				{"ID", spec.Id},
				{"Type", string(spec.Typ)},
				{"Version", spec.Version},
				{"Summary", summary},
				{"Description", desc},
			}
			if spec.EventApi != "" {
				rows = append(rows, []string{"Event API", spec.EventApi})
			}

			jsonOut := map[string]any{
				"id":          spec.Id,
				"type":        spec.Typ,
				"version":     spec.Version,
				"event_api":   spec.EventApi,
				"summary":     summary,
				"description": desc,
			}

			if refs != nil {
				if refs.Input != nil {
					jsonOut["schema_input"] = refs.Input
				}
				if refs.Partitions != nil {
					jsonOut["schema_partitions"] = refs.Partitions
				}
				if refs.Output != nil {
					jsonOut["schema_output"] = refs.Output
				}
			}

			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			parser := moldsdkfunc.New(forgejsschema.NewSdk())
			parsed := parser.ParseSdkFunc(c, fn)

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

			sample := sdkspecz.Sample(fn)
			if sample != nil {
				sampleBytes, _ := json.MarshalIndent(sample, "", "  ")
				rows = append(rows, []string{"Sample Request", "\n" + string(sampleBytes)})
				jsonOut["sample"] = sample
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows:    rows,
				QuietId: []string{spec.Id},
				JSON:    jsonOut,
			}

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	return cmd
}
