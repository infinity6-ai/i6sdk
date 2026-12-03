package sdkwebdocs

import (
	"encoding/json"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdts"
)

// exampleCall is the code of a Try it box. The result is kept in a const
// before it is returned: the editor does not type check what follows a
// top-level return.
func exampleCall(callPath string, args ...string) string {
	return fmt.Sprintf("const result = await %s(%s)\nreturn result", callPath, strings.Join(args, ", "))
}

// apiSample is the sample request of an API, built like
// forgesample.SampleFromApi does, from the API already parsed here.
func apiSample(api *apispecz.Api) map[string]any {
	tdfs := forgesample.IndexTypedefs(&api.Typedefs)
	visited := map[string]bool{}
	out := map[string]any{}
	for name, head := range map[string]*typeastz.Tuple{
		"params":  api.Req.Params.Head,
		"query":   api.Req.Query.Head,
		"headers": api.Req.Headers.Head,
		"payload": api.Req.Payload.Head,
	} {
		if head != nil {
			out[name] = forgesample.SampleFromTuple(*head, tdfs, visited)
		}
	}
	return out
}

// funcSample is the sample request of an SdkFunc, built like
// forgesample.SampleFromFunc does, from the SdkFunc already parsed here.
func funcSample(fn *moldsdkfunc.SdkFunc) map[string]any {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := map[string]bool{}
	out := map[string]any{}
	for name, head := range map[string]*typeastz.Tuple{
		"input":      fn.Req.Input.Head,
		"partitions": fn.Req.Partitions.Head,
	} {
		if head != nil {
			out[name] = forgesample.SampleFromTuple(*head, tdfs, visited)
		}
	}
	return out
}

// sdkTypeSample is a sample value of a handwritten module type, like
// forgesample does for the forge types: Promise<T> and "T | null" are T.
// A request sample (the Try it code) type checks: optional properties are
// left out, functions and files are code. A response sample has every
// property, and leaves functions out. nil is an object with nothing to
// show: {} in code, left out of a response.
func (g *siteGenerator) sdkTypeSample(typ string, request bool, depth int) any {
	typ = strings.TrimSpace(strings.TrimSuffix(strings.TrimSpace(typ), "?"))
	if strings.HasPrefix(typ, "Promise<") && strings.HasSuffix(typ, ">") {
		typ = typ[len("Promise<") : len(typ)-1]
	}
	if !strings.HasPrefix(typ, "{") && (strings.Contains(typ, "=>") || strings.Contains(typ, "Function")) {
		switch {
		case !request:
			return nil
		case strings.Contains(typ, "=> Promise<"):
			return jsCode("async () => {}")
		default:
			return jsCode("() => {}")
		}
	}
	for _, part := range strings.Split(typ, "|") {
		if part = strings.TrimSpace(part); part != "null" && part != "undefined" {
			typ = part
			break
		}
	}
	switch {
	case typ == "string":
		return ""
	case typ == "number":
		return 0
	case typ == "boolean":
		return false
	case strings.HasPrefix(typ, `"`):
		if s, err := strconv.Unquote(typ); err == nil {
			return s // a string literal
		}
		return ""
	case typ != "" && strings.ContainsRune("0123456789-", rune(typ[0])):
		return json.Number(typ) // a number literal
	case strings.HasPrefix(typ, "Array<") && strings.HasSuffix(typ, ">"):
		return sampleList(g.sdkTypeSample(typ[len("Array<"):len(typ)-1], request, depth+1))
	case strings.HasSuffix(typ, "[]"):
		return sampleList(g.sdkTypeSample(strings.TrimSuffix(typ, "[]"), request, depth+1))
	case strings.HasPrefix(typ, "Record<") && strings.HasSuffix(typ, ">"):
		_, value, _ := strings.Cut(typ[len("Record<"):len(typ)-1], ",")
		if v := g.sdkTypeSample(value, request, depth+1); v != nil {
			return map[string]any{"key": v}
		}
		return nil
	case typ == "File":
		if request {
			return jsCode(`new File([], "file.txt")`)
		}
		return ""
	}
	td, ok := g.sdkData.Typedefs[typ]
	if !ok || len(td.Properties) == 0 || depth > 3 {
		return nil // any, an unknown or function type (Fetcher, ...), or too deep
	}
	var obj sampleObject
	for _, p := range td.Properties {
		if request && p.Optional {
			continue // listed in the field table, left out of the code
		}
		if v := g.sdkTypeSample(p.Type, request, depth+1); v != nil || request {
			obj = append(obj, sampleProp{name: p.Name, value: v})
		}
	}
	if len(obj) == 0 {
		return nil
	}
	return obj
}

// sampleObject is an object sample that keeps the property order of its
// type, as in the field table (a map would sort them).
type sampleObject []sampleProp

type sampleProp struct {
	name  string
	value any
}

func (o sampleObject) MarshalJSON() ([]byte, error) {
	var sb strings.Builder
	sb.WriteString("{")
	for i, p := range o {
		if i > 0 {
			sb.WriteString(",")
		}
		fmt.Fprintf(&sb, "%s:%s", jsonString(p.name, ""), jsonString(p.value, ""))
	}
	sb.WriteString("}")
	return []byte(sb.String()), nil
}

// sampleList is a list of one item, empty when the item is nil.
func sampleList(item any) []any {
	if item == nil {
		return []any{}
	}
	return []any{item}
}

// responseExample is a response sample as indented JSON; empty unless the
// sample is an object or a list (a lone "" or 0 tells the reader nothing).
func responseExample(sample any) string {
	switch sample.(type) {
	case map[string]any, []any, sampleObject:
		return jsonString(sample, "  ")
	}
	return ""
}

// jsonString is v as JSON, indented with indent unless it is empty.
func jsonString(v any, indent string) string {
	var b []byte
	var err error
	if indent == "" {
		b, err = json.Marshal(v)
	} else {
		b, err = json.MarshalIndent(v, "", indent)
	}
	if err != nil {
		return "null"
	}
	return string(b)
}

// jsCode is code put in an example as is, not as a JSON value.
type jsCode string

// sampleExampleCode calls an API or SdkFunc with its request sample. An
// authorization header gets the user's token (the SDK adds it only for APIs
// labeled with token_types).
func sampleExampleCode(callPath string, sample any) string {
	if req, ok := sample.(map[string]any); ok {
		if headers, ok := req["headers"].(map[string]any); ok {
			for k := range headers {
				if strings.EqualFold(k, "authorization") {
					headers[k] = jsCode(`"Bearer " + (await sdk.auth().getValidAccessToken())`)
				}
			}
		}
	}
	return exampleCall(callPath, jsLiteral(sample, ""))
}

// handwrittenExampleCode passes the required params, in order.
func (g *siteGenerator) handwrittenExampleCode(m sdkwebdts.Method) string {
	var args []string
	for _, p := range m.Params {
		if p.Optional {
			break
		}
		args = append(args, jsLiteral(g.sdkTypeSample(p.Type, true, 0), ""))
	}
	return exampleCall(m.CallPath, args...)
}

// sampleGroupOrder is the order of the request groups, as in the field
// tables; other keys are sorted.
var sampleGroupOrder = map[string]int{"params": 1, "query": 2, "headers": 3, "payload": 4, "input": 5, "partitions": 6}

var reJsIdent = regexp.MustCompile(`^[A-Za-z_$][A-Za-z0-9_$]*$`)

// jsKey is a property name in a JS literal, quoted unless it is an
// identifier.
func jsKey(name string) string {
	if reJsIdent.MatchString(name) {
		return name
	}
	return jsonString(name, "")
}

// jsLiteral writes a sample as a JS literal.
func jsLiteral(v any, indent string) string {
	switch v := v.(type) {
	case nil:
		return "{}"
	case jsCode:
		return string(v)
	case sampleObject:
		var sb strings.Builder
		for _, p := range v {
			fmt.Fprintf(&sb, "%s  %s: %s,\n", indent, jsKey(p.name), jsLiteral(p.value, indent+"  "))
		}
		return "{\n" + sb.String() + indent + "}"
	case map[string]any:
		if len(v) == 0 {
			return "{}"
		}
		keys := make([]string, 0, len(v))
		for k := range v {
			keys = append(keys, k)
		}
		sort.Slice(keys, func(i, j int) bool {
			oi, oj := sampleGroupOrder[keys[i]], sampleGroupOrder[keys[j]]
			if oi != oj && oi != 0 && oj != 0 {
				return oi < oj
			}
			return keys[i] < keys[j]
		})
		var sb strings.Builder
		for _, k := range keys {
			fmt.Fprintf(&sb, "%s  %s: %s,\n", indent, jsKey(k), jsLiteral(v[k], indent+"  "))
		}
		return "{\n" + sb.String() + indent + "}"
	case []any:
		if len(v) == 0 {
			return "[]"
		}
		var sb strings.Builder
		for _, e := range v {
			fmt.Fprintf(&sb, "%s  %s,\n", indent, jsLiteral(e, indent+"  "))
		}
		return "[\n" + sb.String() + indent + "]"
	case []string:
		items := make([]any, len(v))
		for i, e := range v {
			items[i] = e
		}
		return jsLiteral(items, indent)
	default:
		return jsonString(v, "")
	}
}
