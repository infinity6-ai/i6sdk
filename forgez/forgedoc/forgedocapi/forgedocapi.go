package forgedocapi

import (
	"context"
	"encoding/json"
	"fmt"
	"html"
	"strings"

	"github.com/infinity6-ai/gox/commonz/trokerz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
)

type ParamRow struct {
	Location    string
	Name        string
	Type        string
	Required    string
	Description string
}

func servNameOf(api *apispecz.Api) string {
	if api.Spec.Desc == nil || api.Spec.Desc.Labels == nil {
		return ""
	}
	return api.Spec.Desc.Labels["servname"]
}

func ExtractParamRows(api *apispecz.Api) []ParamRow {
	var rows []ParamRow
	tdfs := forgesample.IndexTypedefs(&api.Typedefs)

	if api.Req.Params.Head != nil {
		if td, ok := tdfs[api.Req.Params.Head.Typ]; ok && td.Properties != nil {
			for _, p := range td.Properties.All() {
				rows = append(rows, ParamRow{
					Location:    "Path",
					Name:        p.Name,
					Type:        p.Typ,
					Required:    "Yes",
					Description: p.Summary,
				})
			}
		}
	}

	if api.Req.Query.Head != nil {
		if td, ok := tdfs[api.Req.Query.Head.Typ]; ok && td.Properties != nil {
			for _, p := range td.Properties.All() {
				rows = append(rows, ParamRow{
					Location:    "Query",
					Name:        p.Name,
					Type:        p.Typ,
					Required:    "No",
					Description: p.Summary,
				})
			}
		}
	}

	if api.Req.Headers.Head != nil {
		if td, ok := tdfs[api.Req.Headers.Head.Typ]; ok && td.Properties != nil {
			for _, p := range td.Properties.All() {
				rows = append(rows, ParamRow{
					Location:    "Header",
					Name:        p.Name,
					Type:        p.Typ,
					Required:    "No",
					Description: p.Summary,
				})
			}
		}
	}

	return rows
}

func SampleApiPayload(td *typeastz.Typedef, tdfs map[string]*typeastz.Typedef) string {
	if td == nil || td.Head == nil {
		return ""
	}
	visited := make(map[string]bool)
	val := forgesample.SampleFromType(td.Head.Typ, tdfs, visited)
	b, err := json.MarshalIndent(val, "", "  ")
	if err != nil {
		return "{}"
	}
	return string(b)
}

func RenderEndpointSection(api *apispecz.Api, group string) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"endpoint\">\n")
	sb.WriteString("    <h2>Endpoint</h2>\n")
	sb.WriteString("    <dl>\n")
	sb.WriteString(fmt.Sprintf("      <dt>Method</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(api.Spec.Method)))
	sb.WriteString(fmt.Sprintf("      <dt>Path</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(api.Spec.Path)))
	if group != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Group</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(group)))
	}
	servName := servNameOf(api)
	if servName != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Service</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(servName)))
	}
	sb.WriteString("    </dl>\n")
	sb.WriteString("  </section>\n")
	return sb.String()
}

func RenderDescriptionSection(api *apispecz.Api) string {
	summary := schemamold.DescSummary(api.Spec.Desc)
	if summary == "" {
		return ""
	}
	var sb strings.Builder
	sb.WriteString("  <section id=\"description\">\n")
	sb.WriteString("    <h2>Description</h2>\n")
	sb.WriteString(fmt.Sprintf("    <p>%s</p>\n", html.EscapeString(summary)))
	sb.WriteString("  </section>\n")
	return sb.String()
}

func RenderParametersSection(api *apispecz.Api) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"parameters\">\n")
	sb.WriteString("    <h2>Parameters</h2>\n")

	rows := ExtractParamRows(api)
	if len(rows) == 0 {
		sb.WriteString("    <p>No parameters required.</p>\n")
	} else {
		sb.WriteString("    <table>\n")
		sb.WriteString("      <thead>\n")
		sb.WriteString("        <tr>\n")
		sb.WriteString("          <th>Location</th>\n")
		sb.WriteString("          <th>Name</th>\n")
		sb.WriteString("          <th>Type</th>\n")
		sb.WriteString("          <th>Required</th>\n")
		sb.WriteString("          <th>Description</th>\n")
		sb.WriteString("        </tr>\n")
		sb.WriteString("      </thead>\n")
		sb.WriteString("      <tbody>\n")
		for _, row := range rows {
			sb.WriteString("        <tr>\n")
			sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(row.Location)))
			sb.WriteString(fmt.Sprintf("          <td><code>%s</code></td>\n", html.EscapeString(row.Name)))
			sb.WriteString(fmt.Sprintf("          <td><code>%s</code></td>\n", html.EscapeString(row.Type)))
			sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(row.Required)))
			sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(row.Description)))
			sb.WriteString("        </tr>\n")
		}
		sb.WriteString("      </tbody>\n")
		sb.WriteString("    </table>\n")
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

func RenderRequestBodySection(api *apispecz.Api) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"request-body\">\n")
	sb.WriteString("    <h2>Request Body</h2>\n")
	if api.Req.Payload.Head == nil {
		sb.WriteString("    <p>No request body required.</p>\n")
	} else {
		tdfs := forgesample.IndexTypedefs(&api.Typedefs)
		typName := api.Req.Payload.Head.Typ
		if typName != "" {
			sb.WriteString(fmt.Sprintf("    <p>Type: <code>%s</code></p>\n", html.EscapeString(typName)))
		}
		sampleJson := SampleApiPayload(&api.Req.Payload, tdfs)
		if sampleJson != "" {
			sb.WriteString(fmt.Sprintf("    <pre><code>%s</code></pre>\n", html.EscapeString(sampleJson)))
		}
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

func RenderResponseBodySection(api *apispecz.Api) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"response-body\">\n")
	sb.WriteString("    <h2>Response Body</h2>\n")
	if api.Resp.Payload.Head == nil {
		sb.WriteString("    <p>No response body returned.</p>\n")
	} else {
		tdfs := forgesample.IndexTypedefs(&api.Typedefs)
		typName := api.Resp.Payload.Head.Typ
		if typName != "" {
			sb.WriteString(fmt.Sprintf("    <p>Type: <code>%s</code></p>\n", html.EscapeString(typName)))
		}
		sampleJson := SampleApiPayload(&api.Resp.Payload, tdfs)
		if sampleJson != "" {
			sb.WriteString(fmt.Sprintf("    <pre><code>%s</code></pre>\n", html.EscapeString(sampleJson)))
		}
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

func RenderContent(ctx context.Context, api *apispecz.Api, group string) string {
	var sb strings.Builder
	sb.WriteString("<article class=\"api-doc\">\n")
	sb.WriteString(RenderEndpointSection(api, group))

	desc := RenderDescriptionSection(api)
	if desc != "" {
		sb.WriteString("\n")
		sb.WriteString(desc)
	}

	sb.WriteString("\n")
	sb.WriteString(RenderParametersSection(api))

	sb.WriteString("\n")
	sb.WriteString(RenderRequestBodySection(api))

	sb.WriteString("\n")
	sb.WriteString(RenderResponseBodySection(api))

	sb.WriteString("</article>")
	return sb.String()
}

func RenderPage(ctx context.Context, templateStr string, api *apispecz.Api, group string) (string, error) {
	summary := schemamold.DescSummary(api.Spec.Desc)
	title := fmt.Sprintf("%s - %s API", api.Spec.Id, group)

	res, err := trokerz.Troke(templateStr, trokerz.Options{
		Ctx:   ctx,
		Begin: "{{",
		End:   "}}",
		Get: func(k string) (string, bool, error) {
			switch strings.TrimSpace(k) {
			case "title":
				return title, true, nil
			case "id":
				return api.Spec.Id, true, nil
			case "group":
				return group, true, nil
			case "method":
				return api.Spec.Method, true, nil
			case "path":
				return api.Spec.Path, true, nil
			case "summary":
				return summary, true, nil
			case "description":
				return summary, true, nil
			case "content":
				return RenderContent(ctx, api, group), true, nil
			case "endpoint":
				return RenderEndpointSection(api, group), true, nil
			case "parameters":
				return RenderParametersSection(api), true, nil
			case "request_body":
				return RenderRequestBodySection(api), true, nil
			case "response_body":
				return RenderResponseBodySection(api), true, nil
			default:
				return "", false, nil
			}
		},
	})
	if err != nil {
		return "", fmt.Errorf("failed to troke api page template: %w", err)
	}
	return res, nil
}
