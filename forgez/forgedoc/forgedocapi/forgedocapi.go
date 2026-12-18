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
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
)

// ParamRow is one row of the Parameters table: a path, query or header field, flattened.
type ParamRow struct {
	Location    string
	Name        string
	Type        string
	Description string
}

func servNameOf(api *apispecz.Api) string {
	if api.Spec.Desc == nil || api.Spec.Desc.Labels == nil {
		return ""
	}
	return api.Spec.Desc.Labels["servname"]
}

// ExtractParamRows flattens the path, query and header params of api into table rows, in that order.
// Unknown types are recorded as gaps in c.
func ExtractParamRows(api *apispecz.Api, c *forgedocfields.Collector) []ParamRow {
	var rows []ParamRow
	tdfs := forgesample.IndexTypedefs(&api.Typedefs)

	add := func(location string, td typeastz.Typedef) {
		if td.Head == nil {
			return
		}
		where := fmt.Sprintf("api %s %s", api.Spec.Id, strings.ToLower(location))
		for _, r := range c.Flatten(where, td.Head.Typ, tdfs) {
			rows = append(rows, ParamRow{
				Location:    location,
				Name:        r.Path,
				Type:        r.Type,
				Description: r.Summary,
			})
		}
	}
	add("Path", api.Req.Params)
	add("Query", api.Req.Query)
	add("Header", api.Req.Headers)

	return rows
}

// SampleApiPayload returns an indented JSON sample of td, or "" when td is empty.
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

// RenderEndpointSection renders the Endpoint section: method, path, service and group.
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

// RenderDescriptionSection renders the Description section, or "" when api has no summary.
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

// RenderParametersSection renders the Parameters table (path, query and header fields).
func RenderParametersSection(api *apispecz.Api, c *forgedocfields.Collector) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"parameters\">\n")
	sb.WriteString("    <h2>Parameters</h2>\n")

	rows := ExtractParamRows(api, c)
	if len(rows) == 0 {
		sb.WriteString("    <p>No parameters required.</p>\n")
	} else {
		sb.WriteString("    <table class=\"fields\">\n")
		sb.WriteString("      <thead>\n")
		sb.WriteString("        <tr>\n")
		sb.WriteString("          <th>Location</th>\n")
		sb.WriteString("          <th>Name</th>\n")
		sb.WriteString("          <th>Type</th>\n")
		sb.WriteString("          <th>Description</th>\n")
		sb.WriteString("        </tr>\n")
		sb.WriteString("      </thead>\n")
		sb.WriteString("      <tbody>\n")
		for _, row := range rows {
			sb.WriteString("        <tr>\n")
			sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(row.Location)))
			sb.WriteString(fmt.Sprintf("          <td><code>%s</code></td>\n", html.EscapeString(row.Name)))
			sb.WriteString(fmt.Sprintf("          <td><code>%s</code></td>\n", html.EscapeString(row.Type)))
			sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(row.Description)))
			sb.WriteString("        </tr>\n")
		}
		sb.WriteString("      </tbody>\n")
		sb.WriteString("    </table>\n")
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

// renderBodySection renders a fields table and a JSON sample for a request or response payload.
func renderBodySection(api *apispecz.Api, c *forgedocfields.Collector, id, title, side, none string, td *typeastz.Typedef) string {
	var sb strings.Builder
	sb.WriteString(fmt.Sprintf("  <section id=\"%s\">\n", id))
	sb.WriteString(fmt.Sprintf("    <h2>%s</h2>\n", title))
	if td.Head == nil {
		sb.WriteString(fmt.Sprintf("    <p>%s</p>\n", none))
	} else {
		tdfs := forgesample.IndexTypedefs(&api.Typedefs)
		where := fmt.Sprintf("api %s %s", api.Spec.Id, side)
		rows := c.Flatten(where, td.Head.Typ, tdfs)
		if len(rows) == 0 {
			sb.WriteString(fmt.Sprintf("    <p>Type: <code>%s</code></p>\n", html.EscapeString(c.Type(where, td.Head.Typ, tdfs))))
		} else {
			sb.WriteString(forgedocfields.RenderTable(rows))
		}
		sampleJson := SampleApiPayload(td, tdfs)
		if sampleJson != "" {
			sb.WriteString(fmt.Sprintf("    <pre><code>%s</code></pre>\n", html.EscapeString(sampleJson)))
		}
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

// RenderRequestBodySection renders the Request Body section: the field table and a JSON sample.
func RenderRequestBodySection(api *apispecz.Api, c *forgedocfields.Collector) string {
	return renderBodySection(api, c, "request-body", "Request Body", "request", "No request body required.", &api.Req.Payload)
}

// RenderResponseBodySection renders the Response Body section: the field table and a JSON sample.
func RenderResponseBodySection(api *apispecz.Api, c *forgedocfields.Collector) string {
	return renderBodySection(api, c, "response-body", "Response Body", "response", "No response body returned.", &api.Resp.Payload)
}

// RenderContent renders the page body. codeSample is the rendered code sample section, placed after the description.
func RenderContent(ctx context.Context, api *apispecz.Api, group string, c *forgedocfields.Collector, codeSample string) string {
	var sb strings.Builder
	sb.WriteString("<article class=\"api-doc\">\n")
	sb.WriteString(RenderEndpointSection(api, group))

	desc := RenderDescriptionSection(api)
	if desc != "" {
		sb.WriteString("\n")
		sb.WriteString(desc)
	}

	if codeSample != "" {
		sb.WriteString("\n")
		sb.WriteString(codeSample)
	}

	sb.WriteString("\n")
	sb.WriteString(RenderParametersSection(api, c))

	sb.WriteString("\n")
	sb.WriteString(RenderRequestBodySection(api, c))

	sb.WriteString("\n")
	sb.WriteString(RenderResponseBodySection(api, c))

	sb.WriteString("</article>")
	return sb.String()
}

// RenderPage fills the page template. sidebar is the rendered navigation for {{sidebar}};
// codeSample is the rendered code sample section for {{code_sample}}, also placed inside {{content}}.
func RenderPage(ctx context.Context, templateStr string, api *apispecz.Api, group string, c *forgedocfields.Collector, sidebar string, codeSample string) (string, error) {
	summary := schemamold.DescSummary(api.Spec.Desc)
	name := schemamold.DescName(api.Spec.Desc)
	if name == "" {
		name = api.Spec.Id
	}
	title := fmt.Sprintf("%s – %s API | %s", name, group, forgedocnav.SiteName)
	canonical := forgedocnav.CanonicalUrl(forgedocnav.ApiHref(group, api.Spec.Id))

	res, err := trokerz.Troke(templateStr, trokerz.Options{
		Ctx:   ctx,
		Begin: "{{",
		End:   "}}",
		Get: func(k string) (string, bool, error) {
			switch strings.TrimSpace(k) {
			case "title":
				return html.EscapeString(title), true, nil
			case "name":
				return html.EscapeString(name), true, nil
			case "meta_description":
				return html.EscapeString(summary), true, nil
			case "canonical":
				return html.EscapeString(canonical), true, nil
			case "root":
				return "../../", true, nil
			case "sidebar":
				return sidebar, true, nil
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
			case "badge":
				if group == "lowlevel" || strings.HasPrefix(api.Spec.Id, "lowlevel-") {
					return ` <span class="badge badge-lowlevel">LOWLEVEL</span>`, true, nil
				}
				return "", true, nil
			case "callout":
				if group == "lowlevel" || strings.HasPrefix(api.Spec.Id, "lowlevel-") {
					return `<aside class="callout callout-lowlevel" role="alert">
  <div class="callout-header">
    <svg class="icon icon-hazard" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
    <strong>LOWLEVEL API &mdash; No Backwards Compatibility Guarantee</strong>
  </div>
  <p>
    This API is fully supported, callable, and documented, but is explicitly exempt from backwards compatibility
    guarantees. Parameters, return types, query names, tensor layouts, and local SQLite schemas may change across
    minor and patch releases without notice.
  </p>
</aside>`, true, nil
				}
				return "", true, nil
			case "content":
				return RenderContent(ctx, api, group, c, codeSample), true, nil
			case "code_sample":
				return codeSample, true, nil
			case "endpoint":
				return RenderEndpointSection(api, group), true, nil
			case "parameters":
				return RenderParametersSection(api, c), true, nil
			case "request_body":
				return RenderRequestBodySection(api, c), true, nil
			case "response_body":
				return RenderResponseBodySection(api, c), true, nil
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
