// Package forgedocsnippet writes the call snippets shown in the docs code sample editor.
//
// Each API and SDK function page gets one snippet per language, showing only the call.
// The client setup is written once, by Setup, for the index page.
// Method names come from the JS and Python generators, so a snippet never shows a name the SDK doesn't have.
// An item without a registered group is a gap: gaps are collected and returned by Err so the build fails.
package forgedocsnippet

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"maps"
	"regexp"
	"slices"
	"strings"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// JsBundleUrl is the classic <script> bundle of the latest JS SDK release, as documented in sdkweb/README.md.
const JsBundleUrl = "https://sdk.lp.infinity6.ai/release/sdkweb/latest/bundle/i6sdkweb.min.js"

// Snippets holds one snippet per language. An empty snippet gets no tab.
type Snippets struct {
	Js string
	Py string
	// Curl and Http are the REST request of an API; empty for SDK functions.
	Curl string
	Http string
}

// tab is one language tab of a code sample section.
type tab struct {
	lang  string // data-lang value, read by docs.js
	label string
	text  string
}

func (s Snippets) tabs() []tab {
	var out []tab
	for _, t := range []tab{
		{"javascript", "JavaScript", s.Js},
		{"python", "Python", s.Py},
		{"curl", "curl", s.Curl},
		{"http", "HTTP", s.Http},
	} {
		if t.text != "" {
			out = append(out, t)
		}
	}
	return out
}

// Collector writes snippets and remembers every gap it meets.
type Collector struct {
	Gaps []string
}

// Err returns an error listing every gap, or nil when there is none.
func (c *Collector) Err() error {
	if len(c.Gaps) == 0 {
		return nil
	}
	return errors.New("doc snippet gaps:\n  " + strings.Join(c.Gaps, "\n  "))
}

// field is one top-level request field, kept in a fixed order.
type field struct {
	name  string
	value any
}

// Api returns the snippets of api: sdk.apis.<group>.<name>(req), client.apis.<group>.<name>(req),
// and the REST request as curl and raw HTTP.
func (c *Collector) Api(api *apispecz.Api) Snippets {
	grp := sdkspecz.ApiGroup(api.Spec.Id)
	if grp == "" {
		c.Gaps = append(c.Gaps, fmt.Sprintf("api %s: no group in sdkspecz", api.Spec.Id))
		return Snippets{}
	}

	tdfs := forgesample.IndexTypedefs(&api.Typedefs)
	visited := make(map[string]bool)
	var req []field
	if api.Req.Params.Head != nil {
		req = append(req, field{"params", forgesample.SampleFromType(api.Req.Params.Head.Typ, tdfs, visited)})
	}
	if api.Req.Query.Head != nil {
		req = append(req, field{"query", forgesample.SampleFromType(api.Req.Query.Head.Typ, tdfs, visited)})
	}
	if api.Req.Headers.Head != nil {
		req = append(req, field{"headers", forgesample.SampleFromType(api.Req.Headers.Head.Typ, tdfs, visited)})
	}
	if api.Req.Payload.Head != nil {
		req = append(req, field{"payload", forgesample.SampleFromType(api.Req.Payload.Head.Typ, tdfs, visited)})
	}

	out := Snippets{
		Js: jsCall("sdk.apis."+grp+"."+forgejsapi.MethodName(api), req),
		Py: pyCall("client.apis."+grp+"."+forgepyapi.MethodName(api), req),
	}
	if r, ok := c.rest(api, req); ok {
		out.Curl = r.curl()
		out.Http = r.http()
	}
	return out
}

// Func returns the call snippets of fn: sdk.funcs.<group>.<name>(req) and client.funcs.<group>.<name>(req).
func (c *Collector) Func(fn *forgesdkfunc.SdkFunc) Snippets {
	grp, ok := sdkspecz.FindDashFuncGroup(fn.Spec.Id)
	if !ok {
		grp, ok = sdkspecz.FindInferFuncGroup(fn.Spec.Id)
	}
	if !ok || grp == "" {
		c.Gaps = append(c.Gaps, fmt.Sprintf("func %s: no group in sdkspecz", fn.Spec.Id))
		return Snippets{}
	}

	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)
	var req []field
	if fn.Req.Input.Head != nil {
		req = append(req, field{"input", forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)})
	}
	if fn.Req.Partitions.Head != nil {
		req = append(req, field{"partitions", forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)})
	}
	if fn.Req.Params.Head != nil {
		req = append(req, field{"params", forgesample.SampleFromType(fn.Req.Params.Head.Typ, tdfs, visited)})
	}

	return Snippets{
		Js: jsCall("sdk.product."+grp+"."+forgejssdkfunc.MethodName(fn), req),
		Py: pyCall("client.product."+grp+"."+forgepysdkfunc.MethodName(fn), req),
	}
}

// Setup returns the client setup snippets shown once on the index page.
// Both use the SDK default config; no service hostname is written here.
func Setup() Snippets {
	return Snippets{
		Js: "// Load the SDK with a classic script tag:\n" +
			"// <script src=\"" + JsBundleUrl + "\"></script>\n" +
			"\n" +
			"const sdk = new Sdk();\n",
		Py: "import i6sdkpy\n" +
			"\n" +
			"client = i6sdkpy.create_client()\n",
	}
}

// RenderSection renders the code sample section as a dark code box: one tab per non-empty snippet in
// its header, the editor mount point and one <pre data-lang> per tab. The <pre> blocks are what a page without JS shows; docs.js reads them
// into the editor and hides them.
func RenderSection(id, title string, s Snippets) string {
	var sb strings.Builder
	fmt.Fprintf(&sb, "  <section id=\"%s\" class=\"code-sample\">\n", html.EscapeString(id))
	fmt.Fprintf(&sb, "    <h2>%s</h2>\n", html.EscapeString(title))
	sb.WriteString("    <div class=\"code-box-wrapper\">\n")
	sb.WriteString("      <div class=\"code-box-header lang-tabs\">\n")
	tabs := s.tabs()
	for _, t := range tabs {
		fmt.Fprintf(&sb, "        <button type=\"button\" data-lang=\"%s\">%s</button>\n", t.lang, html.EscapeString(t.label))
	}
	sb.WriteString("        <button type=\"button\" class=\"copy\">Copy</button>\n")
	sb.WriteString("      </div>\n")
	sb.WriteString("      <div class=\"code-editor\"></div>\n")
	for _, t := range tabs {
		fmt.Fprintf(&sb, "      <pre data-lang=\"%s\"><code>%s</code></pre>\n", t.lang, html.EscapeString(t.text))
	}
	sb.WriteString("    </div>\n")
	sb.WriteString("  </section>\n")
	return sb.String()
}

func jsCall(target string, req []field) string {
	var b strings.Builder
	if len(req) == 0 {
		fmt.Fprintf(&b, "const res = await %s();\n", target)
	} else {
		b.WriteString("const req = {\n")
		for _, f := range req {
			fmt.Fprintf(&b, "  %s: %s,\n", jsKey(f.name), literal(f.value, langJs, 1))
		}
		b.WriteString("};\n\n")
		fmt.Fprintf(&b, "const res = await %s(req);\n", target)
	}
	b.WriteString("console.log(res);\n")
	return b.String()
}

func pyCall(target string, req []field) string {
	var b strings.Builder
	if len(req) == 0 {
		fmt.Fprintf(&b, "res = %s()\n", target)
	} else {
		b.WriteString("req = {\n")
		for _, f := range req {
			fmt.Fprintf(&b, "    %s: %s,\n", jsonString(f.name), literal(f.value, langPy, 1))
		}
		b.WriteString("}\n\n")
		fmt.Fprintf(&b, "res = %s(req)\n", target)
	}
	b.WriteString("print(res)\n")
	return b.String()
}

type lang int

const (
	langJs lang = iota
	langPy
)

func (l lang) indent() string {
	if l == langPy {
		return "    "
	}
	return "  "
}

// literal writes v as a JS or Python value. Objects and lists of objects span several lines, indented at depth.
func literal(v any, l lang, depth int) string {
	switch val := v.(type) {
	case nil:
		if l == langPy {
			return "None"
		}
		return "null"
	case bool:
		switch {
		case l == langPy && val:
			return "True"
		case l == langPy:
			return "False"
		case val:
			return "true"
		default:
			return "false"
		}
	case string:
		return jsonString(val)
	case map[string]any:
		if len(val) == 0 {
			return "{}"
		}
		keys := slices.Sorted(maps.Keys(val))
		inner := strings.Repeat(l.indent(), depth+1)
		var b strings.Builder
		b.WriteString("{\n")
		for _, k := range keys {
			key := jsonString(k)
			if l == langJs {
				key = jsKey(k)
			}
			fmt.Fprintf(&b, "%s%s: %s,\n", inner, key, literal(val[k], l, depth+1))
		}
		b.WriteString(strings.Repeat(l.indent(), depth) + "}")
		return b.String()
	case []any:
		if len(val) == 0 {
			return "[]"
		}
		items := make([]string, len(val))
		multiline := false
		for i, item := range val {
			items[i] = literal(item, l, depth+1)
			if strings.Contains(items[i], "\n") {
				multiline = true
			}
		}
		if !multiline {
			return "[" + strings.Join(items, ", ") + "]"
		}
		inner := strings.Repeat(l.indent(), depth+1)
		var b strings.Builder
		b.WriteString("[\n")
		for _, item := range items {
			fmt.Fprintf(&b, "%s%s,\n", inner, item)
		}
		b.WriteString(strings.Repeat(l.indent(), depth) + "]")
		return b.String()
	default:
		// Numbers and anything else JSON can write: valid in both languages.
		bs, err := json.Marshal(val)
		if err != nil {
			return jsonString(fmt.Sprint(val))
		}
		return string(bs)
	}
}

var jsIdent = regexp.MustCompile(`^[A-Za-z_$][A-Za-z0-9_$]*$`)

// jsKey writes an object key bare when it is a JS identifier, quoted otherwise.
func jsKey(k string) string {
	if jsIdent.MatchString(k) {
		return k
	}
	return jsonString(k)
}

// jsonString quotes s as a JSON string, which is valid in JS and Python. HTML characters are not escaped.
func jsonString(s string) string {
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(s); err != nil {
		return `""`
	}
	return strings.TrimSuffix(buf.String(), "\n")
}
