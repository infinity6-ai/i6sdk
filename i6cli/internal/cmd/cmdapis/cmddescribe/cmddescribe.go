package cmddescribe

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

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
