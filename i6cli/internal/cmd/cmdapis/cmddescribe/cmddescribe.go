package cmddescribe

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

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

func resolveService(path string) string {
	if strings.HasPrefix(path, "/api/userz/") {
		return "userz"
	}
	if strings.HasPrefix(path, "/api/model/") {
		return "tfinfer"
	}
	return "decsuite"
}

// New constructs the 'describe' command under 'i6 apis'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "describe <api-id>",
		Short: "Describe a platform RPC endpoint and its schemas",
		Long:  `Inspects HTTP method, path, parameter schema, header expectations, and body payload schema.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			apiId := args[0]
			api, err := findApi(apiId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			spec := api.ApiSpec()
			refs := api.ApiDataRefs()

			service := resolveService(spec.Path)
			summary := ""
			markdown := ""
			tokenType := "none"

			if spec.Desc != nil {
				if d := spec.Desc(); d != nil {
					summary = d.Summary
					markdown = d.Markdown
					if tt, ok := d.Labels[speclabeltokentype.Key]; ok && tt != "" {
						tokenType = tt
					}
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			rows := [][]string{
				{"API ID", spec.Id},
				{"HTTP Method", spec.Method},
				{"Path", spec.Path},
				{"Backend Service", service},
				{"Required Auth", tokenType},
				{"Summary", summary},
			}
			if markdown != "" {
				rows = append(rows, []string{"Description", markdown})
			}

			jsonOut := map[string]any{
				"id":          spec.Id,
				"method":      spec.Method,
				"path":        spec.Path,
				"service":     service,
				"token_type":  tokenType,
				"summary":     summary,
				"description": markdown,
			}

			if refs.PathParams != nil {
				jsonOut["schema_path_params"] = refs.PathParams
			}
			if refs.QueryParams != nil {
				jsonOut["schema_query_params"] = refs.QueryParams
			}
			if refs.ReqHeaders != nil {
				jsonOut["schema_headers"] = refs.ReqHeaders
			}
			if refs.ReqBody != nil {
				jsonOut["schema_req_body"] = refs.ReqBody
			}
			if refs.RespBody != nil {
				jsonOut["schema_resp_body"] = refs.RespBody
			}

			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			parser := apispecz.New(schemamold.New())
			parsed := parser.ParseApi(c, api)

			var jsdoc strings.Builder
			jsdoc.WriteString("/**\n")
			jsdoc.WriteString(fmt.Sprintf(" * [%s] %s\n", spec.Method, spec.Path))
			if summary != "" {
				jsdoc.WriteString(" *\n")
				jsdoc.WriteString(fmt.Sprintf(" * %s\n", summary))
			}
			if markdown != "" && markdown != summary {
				jsdoc.WriteString(" *\n")
				for _, line := range strings.Split(markdown, "\n") {
					jsdoc.WriteString(fmt.Sprintf(" * %s\n", line))
				}
			}
			jsdoc.WriteString(" *\n")
			apiCamelId := parsed.Spec.CamelId
			hasReq := parsed.Req.Params.Head != nil || parsed.Req.Query.Head != nil || parsed.Req.Headers.Head != nil || parsed.Req.Payload.Head != nil
			if hasReq {
				jsdoc.WriteString(fmt.Sprintf(" * @param {%sReq} req\n", apiCamelId))
			}
			jsdoc.WriteString(fmt.Sprintf(" * @returns {Promise<%sResp>}\n", apiCamelId))
			jsdoc.WriteString(" */\n\n")
			jsdoc.WriteString(schemamold.FormatTypedefs(&parsed.Typedefs))
			jsdocStr := strings.TrimSpace(jsdoc.String())

			rows = append(rows, []string{"JSDoc", "\n" + jsdocStr})
			jsonOut["jsdoc"] = jsdocStr
			jsonOut["typedefs"] = parsed.Typedefs.All()

			sample := apicollectionz.Sample(api)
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
