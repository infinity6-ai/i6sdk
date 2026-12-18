package forgedocfunc

import (
	"context"
	"encoding/json"
	"fmt"
	"html"
	"strings"

	"github.com/infinity6-ai/gox/commonz/trokerz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
)

// SampleFuncReq returns an indented JSON sample of the request ({input, partitions}), or "" when fn takes none.
func SampleFuncReq(fn *forgesdkfunc.SdkFunc) string {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if fn.Req.Input.Head != nil {
		out["input"] = forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)
	}
	if fn.Req.Partitions.Head != nil {
		out["partitions"] = forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)
	}
	if fn.Req.Params.Head != nil {
		out["params"] = forgesample.SampleFromType(fn.Req.Params.Head.Typ, tdfs, visited)
	}
	if len(out) == 0 {
		return ""
	}
	b, err := json.MarshalIndent(out, "", "  ")
	if err != nil {
		return "{}"
	}
	return string(b)
}

// SampleFuncResp returns an indented JSON sample of the response ({output}), or "" when fn returns none.
func SampleFuncResp(fn *forgesdkfunc.SdkFunc) string {
	if fn.Resp.Output.Head == nil {
		return ""
	}
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)
	out := map[string]any{
		"output": forgesample.SampleFromType(fn.Resp.Output.Head.Typ, tdfs, visited),
	}
	b, err := json.MarshalIndent(out, "", "  ")
	if err != nil {
		return "{}"
	}
	return string(b)
}

// RenderFuncInfoSection renders the Function Details section: id, group, version, type, event API and table.
func RenderFuncInfoSection(fn *forgesdkfunc.SdkFunc, group string) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"func-info\">\n")
	sb.WriteString("    <h2>Function Details</h2>\n")
	sb.WriteString("    <dl>\n")
	sb.WriteString(fmt.Sprintf("      <dt>Function ID</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(fn.Spec.Id)))
	if group != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Group</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(group)))
	}
	if fn.Spec.Version != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Version</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(fn.Spec.Version)))
	}
	if fn.Spec.Typ != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Type</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(string(fn.Spec.Typ))))
	}
	if fn.Spec.EventTable.Optional().Or("") != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Event Table</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(fn.Spec.EventTable.Optional().Or(""))))
	}
	if fn.Spec.Table != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Table</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(fn.Spec.Table)))
	}
	sb.WriteString("    </dl>\n")
	sb.WriteString("  </section>\n")
	return sb.String()
}

// RenderDescriptionSection renders the Description section, or "" when fn has no summary.
func RenderDescriptionSection(fn *forgesdkfunc.SdkFunc) string {
	summary := schemamold.DescSummary(fn.Spec.Desc)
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

// renderFieldsSection renders the flattened fields of one part of a function (input, partitions, output).
func renderFieldsSection(fn *forgesdkfunc.SdkFunc, c *forgedocfields.Collector, id, title, part, none string, td *typeastz.Typedef) string {
	var sb strings.Builder
	sb.WriteString(fmt.Sprintf("  <section id=\"%s\">\n", id))
	sb.WriteString(fmt.Sprintf("    <h2>%s</h2>\n", title))
	if td.Head == nil {
		sb.WriteString(fmt.Sprintf("    <p>%s</p>\n", none))
	} else {
		tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
		where := fmt.Sprintf("func %s %s", fn.Spec.Id, part)
		rows := c.Flatten(where, td.Head.Typ, tdfs)
		if len(rows) == 0 {
			sb.WriteString(fmt.Sprintf("    <p>Type: <code>%s</code></p>\n", html.EscapeString(c.Type(where, td.Head.Typ, tdfs))))
		} else {
			sb.WriteString(forgedocfields.RenderTable(rows))
		}
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

// RenderInputSection renders the Input field table.
func RenderInputSection(fn *forgesdkfunc.SdkFunc, c *forgedocfields.Collector) string {
	return renderFieldsSection(fn, c, "input", "Input", "input", "No input required.", &fn.Req.Input)
}

// RenderPartitionsSection renders the Partitions field table.
func RenderPartitionsSection(fn *forgesdkfunc.SdkFunc, c *forgedocfields.Collector) string {
	return renderFieldsSection(fn, c, "partitions", "Partitions", "partitions", "No partitions required.", &fn.Req.Partitions)
}

// RenderParamsSection renders the Params field table.
func RenderParamsSection(fn *forgesdkfunc.SdkFunc, c *forgedocfields.Collector) string {
	return renderFieldsSection(fn, c, "params", "Params", "params", "No params required.", &fn.Req.Params)
}

// RenderOutputSection renders the Output field table.
func RenderOutputSection(fn *forgesdkfunc.SdkFunc, c *forgedocfields.Collector) string {
	return renderFieldsSection(fn, c, "output", "Output", "output", "No output returned.", &fn.Resp.Output)
}

// RenderRequestSampleSection renders the Request Sample section with the JSON request sample.
func RenderRequestSampleSection(fn *forgesdkfunc.SdkFunc) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"request-sample\">\n")
	sb.WriteString("    <h2>Request Sample</h2>\n")
	sampleJson := SampleFuncReq(fn)
	if sampleJson == "" {
		sb.WriteString("    <p>No request parameters required.</p>\n")
	} else {
		sb.WriteString(fmt.Sprintf("    <pre><code>%s</code></pre>\n", html.EscapeString(sampleJson)))
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

// RenderResponseSampleSection renders the Response Sample section with the JSON response sample.
func RenderResponseSampleSection(fn *forgesdkfunc.SdkFunc) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"response-sample\">\n")
	sb.WriteString("    <h2>Response Sample</h2>\n")
	sampleJson := SampleFuncResp(fn)
	if sampleJson == "" {
		sb.WriteString("    <p>No response output returned.</p>\n")
	} else {
		sb.WriteString(fmt.Sprintf("    <pre><code>%s</code></pre>\n", html.EscapeString(sampleJson)))
	}
	sb.WriteString("  </section>\n")
	return sb.String()
}

// IsLowlevel reports whether the SdkFunc is classified under the low-level tier.
func IsLowlevel(fn *forgesdkfunc.SdkFunc) bool {
	if strings.HasPrefix(fn.Spec.Id, "lowlevel-") || strings.HasPrefix(fn.Spec.Id, "infer-") || strings.HasPrefix(fn.Spec.Id, "dash-") {
		return true
	}
	return false
}

// RenderBadge returns the LOWLEVEL badge HTML if fn is low-level, or empty string.
func RenderBadge(fn *forgesdkfunc.SdkFunc) string {
	if !IsLowlevel(fn) {
		return ""
	}
	return ` <span class="badge badge-lowlevel">LOWLEVEL</span>`
}

// RenderCallout returns the prominent LOWLEVEL warning callout HTML if fn is low-level, or empty string.
func RenderCallout(fn *forgesdkfunc.SdkFunc) string {
	if !IsLowlevel(fn) {
		return ""
	}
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
</aside>`
}

// RenderContent renders the page body. codeSample is the rendered code sample section, placed after the description.
func RenderContent(ctx context.Context, fn *forgesdkfunc.SdkFunc, group string, c *forgedocfields.Collector, codeSample string) string {
	var sb strings.Builder
	sb.WriteString("<article class=\"func-doc\">\n")
	if IsLowlevel(fn) {
		sb.WriteString(RenderCallout(fn))
		sb.WriteString("\n")
	}
	sb.WriteString(RenderFuncInfoSection(fn, group))

	desc := RenderDescriptionSection(fn)
	if desc != "" {
		sb.WriteString("\n")
		sb.WriteString(desc)
	}

	if codeSample != "" {
		sb.WriteString("\n")
		sb.WriteString(codeSample)
	}

	sb.WriteString("\n")
	sb.WriteString(RenderInputSection(fn, c))

	sb.WriteString("\n")
	sb.WriteString(RenderPartitionsSection(fn, c))

	if fn.Req.Params.Head != nil {
		sb.WriteString("\n")
		sb.WriteString(RenderParamsSection(fn, c))
	}

	sb.WriteString("\n")
	sb.WriteString(RenderRequestSampleSection(fn))

	sb.WriteString("\n")
	sb.WriteString(RenderOutputSection(fn, c))

	sb.WriteString("\n")
	sb.WriteString(RenderResponseSampleSection(fn))

	sb.WriteString("</article>")
	return sb.String()
}

// RenderPage fills the page template. sidebar is the rendered navigation for {{sidebar}};
// codeSample is the rendered code sample section for {{code_sample}}, also placed inside {{content}}.
func RenderPage(ctx context.Context, templateStr string, fn *forgesdkfunc.SdkFunc, group string, c *forgedocfields.Collector, sidebar string, codeSample string) (string, error) {
	summary := schemamold.DescSummary(fn.Spec.Desc)
	name := schemamold.DescName(fn.Spec.Desc)
	if name == "" {
		name = fn.Spec.Id
	}
	title := fmt.Sprintf("%s – %s Function | %s", name, group, forgedocnav.SiteName)
	canonical := forgedocnav.CanonicalUrl(forgedocnav.FuncHref(group, fn.Spec.Id))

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
				return fn.Spec.Id, true, nil
			case "group":
				return group, true, nil
			case "version":
				return fn.Spec.Version, true, nil
			case "func_type":
				return string(fn.Spec.Typ), true, nil
			case "event_table":
				return fn.Spec.EventTable.Optional().Or(""), true, nil
			case "table":
				return fn.Spec.Table, true, nil
			case "summary":
				return summary, true, nil
			case "description":
				return summary, true, nil
			case "content":
				return RenderContent(ctx, fn, group, c, codeSample), true, nil
			case "code_sample":
				return codeSample, true, nil
			case "func_info":
				return RenderFuncInfoSection(fn, group), true, nil
			case "input":
				return RenderInputSection(fn, c), true, nil
			case "partitions":
				return RenderPartitionsSection(fn, c), true, nil
			case "params":
				return RenderParamsSection(fn, c), true, nil
			case "output":
				return RenderOutputSection(fn, c), true, nil
			case "request_sample":
				return RenderRequestSampleSection(fn), true, nil
			case "response_sample":
				return RenderResponseSampleSection(fn), true, nil
			case "badge":
				return RenderBadge(fn), true, nil
			case "callout":
				return RenderCallout(fn), true, nil
			default:
				return "", false, nil
			}
		},
	})
	if err != nil {
		return "", fmt.Errorf("failed to troke func page template: %w", err)
	}
	return res, nil
}
