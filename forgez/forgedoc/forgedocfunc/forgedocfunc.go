package forgedocfunc

import (
	"context"
	"encoding/json"
	"fmt"
	"html"
	"strings"

	"github.com/infinity6-ai/gox/commonz/trokerz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
)

type FuncParamRow struct {
	Category    string
	Name        string
	Type        string
	Description string
}

func ExtractFuncParamRows(fn *moldsdkfunc.SdkFunc) []FuncParamRow {
	var rows []FuncParamRow
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)

	if fn.Req.Input.Head != nil {
		if td, ok := tdfs[fn.Req.Input.Head.Typ]; ok && td.Properties != nil {
			for _, p := range td.Properties.All() {
				rows = append(rows, FuncParamRow{
					Category:    "Input",
					Name:        p.Name,
					Type:        p.Typ,
					Description: p.Summary,
				})
			}
		}
	}

	if fn.Req.Partitions.Head != nil {
		if td, ok := tdfs[fn.Req.Partitions.Head.Typ]; ok && td.Properties != nil {
			for _, p := range td.Properties.All() {
				rows = append(rows, FuncParamRow{
					Category:    "Partition",
					Name:        p.Name,
					Type:        p.Typ,
					Description: p.Summary,
				})
			}
		}
	}

	return rows
}

func SampleFuncReq(fn *moldsdkfunc.SdkFunc) string {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if fn.Req.Input.Head != nil {
		out["input"] = forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)
	}
	if fn.Req.Partitions.Head != nil {
		out["partitions"] = forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)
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

func SampleFuncResp(fn *moldsdkfunc.SdkFunc) string {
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

func RenderFuncInfoSection(fn *moldsdkfunc.SdkFunc, group string) string {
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
	if fn.Spec.EventApi != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Event API</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(fn.Spec.EventApi)))
	}
	if fn.Spec.Table != "" {
		sb.WriteString(fmt.Sprintf("      <dt>Table</dt>\n      <dd><code>%s</code></dd>\n", html.EscapeString(fn.Spec.Table)))
	}
	sb.WriteString("    </dl>\n")
	sb.WriteString("  </section>\n")
	return sb.String()
}

func RenderDescriptionSection(fn *moldsdkfunc.SdkFunc) string {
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

func RenderParametersSection(fn *moldsdkfunc.SdkFunc) string {
	var sb strings.Builder
	sb.WriteString("  <section id=\"parameters\">\n")
	sb.WriteString("    <h2>Parameters</h2>\n")

	rows := ExtractFuncParamRows(fn)
	if len(rows) == 0 {
		sb.WriteString("    <p>No parameters required.</p>\n")
	} else {
		sb.WriteString("    <table>\n")
		sb.WriteString("      <thead>\n")
		sb.WriteString("        <tr>\n")
		sb.WriteString("          <th>Category</th>\n")
		sb.WriteString("          <th>Name</th>\n")
		sb.WriteString("          <th>Type</th>\n")
		sb.WriteString("          <th>Description</th>\n")
		sb.WriteString("        </tr>\n")
		sb.WriteString("      </thead>\n")
		sb.WriteString("      <tbody>\n")
		for _, row := range rows {
			sb.WriteString("        <tr>\n")
			sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(row.Category)))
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

func RenderRequestSampleSection(fn *moldsdkfunc.SdkFunc) string {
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

func RenderResponseSampleSection(fn *moldsdkfunc.SdkFunc) string {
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

func RenderContent(ctx context.Context, fn *moldsdkfunc.SdkFunc, group string) string {
	var sb strings.Builder
	sb.WriteString("<article class=\"func-doc\">\n")
	sb.WriteString(RenderFuncInfoSection(fn, group))

	desc := RenderDescriptionSection(fn)
	if desc != "" {
		sb.WriteString("\n")
		sb.WriteString(desc)
	}

	sb.WriteString("\n")
	sb.WriteString(RenderParametersSection(fn))

	sb.WriteString("\n")
	sb.WriteString(RenderRequestSampleSection(fn))

	sb.WriteString("\n")
	sb.WriteString(RenderResponseSampleSection(fn))

	sb.WriteString("</article>")
	return sb.String()
}

func RenderPage(ctx context.Context, templateStr string, fn *moldsdkfunc.SdkFunc, group string) (string, error) {
	summary := schemamold.DescSummary(fn.Spec.Desc)
	title := fmt.Sprintf("%s - %s Function", fn.Spec.Id, group)

	res, err := trokerz.Troke(templateStr, trokerz.Options{
		Ctx:   ctx,
		Begin: "{{",
		End:   "}}",
		Get: func(k string) (string, bool, error) {
			switch strings.TrimSpace(k) {
			case "title":
				return title, true, nil
			case "id":
				return fn.Spec.Id, true, nil
			case "group":
				return group, true, nil
			case "version":
				return fn.Spec.Version, true, nil
			case "func_type":
				return string(fn.Spec.Typ), true, nil
			case "event_api":
				return fn.Spec.EventApi, true, nil
			case "table":
				return fn.Spec.Table, true, nil
			case "summary":
				return summary, true, nil
			case "description":
				return summary, true, nil
			case "content":
				return RenderContent(ctx, fn, group), true, nil
			case "func_info":
				return RenderFuncInfoSection(fn, group), true, nil
			case "parameters":
				return RenderParametersSection(fn), true, nil
			case "request_sample":
				return RenderRequestSampleSection(fn), true, nil
			case "response_sample":
				return RenderResponseSampleSection(fn), true, nil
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
