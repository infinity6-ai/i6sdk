package forgesample

import (
	"context"
	"fmt"
	"maps"
	"slices"
	"strings"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// Sample produces an empty documentation sample value from an Api, SdkFunc, or Typedef.
// It uses the underlying typeastz.Typedef AST without reflection or Go struct allocation:
// - string: ""
// - number: 0
// - boolean: false
// - array: [ <sample-element> ]
// - map / record: { "key": "" }
// - object: { ...all fields populated recursively... }
func Sample(ctx context.Context, target any) any {
	switch v := target.(type) {
	case sdkfuncz.Func:
		return SampleFromFunc(ctx, v)
	case apiz.Api:
		return SampleFromApi(ctx, v)
	case *typeastz.Typedef:
		return SampleFromTypedef(v, nil, make(map[string]bool))
	}
	return nil
}

// SampleFromFunc produces a sample request map for an SdkFunc.
func SampleFromFunc(ctx context.Context, fn sdkfuncz.Func) map[string]any {
	if fn == nil {
		return nil
	}
	parsed := moldsdkfunc.New(nil).ParseSdkFunc(ctx, fn)
	tdfs := IndexTypedefs(&parsed.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if parsed.Req.Input.Head != nil {
		out["input"] = SampleFromType(parsed.Req.Input.Head.Typ, tdfs, visited)
	}
	if parsed.Req.Partitions.Head != nil {
		out["partitions"] = SampleFromType(parsed.Req.Partitions.Head.Typ, tdfs, visited)
	}
	return out
}

// SampleFromApi produces a sample request map for a REST Api.
func SampleFromApi(ctx context.Context, api apiz.Api) map[string]any {
	if api == nil {
		return nil
	}
	parsed := apispecz.New(nil).ParseApi(ctx, api)
	tdfs := IndexTypedefs(&parsed.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if parsed.Req.Params.Head != nil {
		out["params"] = SampleFromType(parsed.Req.Params.Head.Typ, tdfs, visited)
	}
	if parsed.Req.Query.Head != nil {
		out["query"] = SampleFromType(parsed.Req.Query.Head.Typ, tdfs, visited)
	}
	if parsed.Req.Headers.Head != nil {
		out["headers"] = SampleFromType(parsed.Req.Headers.Head.Typ, tdfs, visited)
	}
	if parsed.Req.Payload.Head != nil {
		out["payload"] = SampleFromType(parsed.Req.Payload.Head.Typ, tdfs, visited)
	}
	return out
}

// SampleFromTypedef produces a sample value from a specific Typedef.
func SampleFromTypedef(td *typeastz.Typedef, tdfs map[string]*typeastz.Typedef, visited map[string]bool) any {
	if td == nil {
		return nil
	}
	if td.Properties != nil {
		m := make(map[string]any)
		for _, prop := range td.Properties.All() {
			m[prop.Name] = SampleFromType(prop.Typ, tdfs, visited)
		}
		return m
	}
	if td.Head != nil {
		return SampleFromType(td.Head.Typ, tdfs, visited)
	}
	return ""
}

// SampleFromType produces a sample value for a type name string (e.g. "string", "number", "Array<T>", "Record<K,V>", "MyType").
func SampleFromType(typ string, tdfs map[string]*typeastz.Typedef, visited map[string]bool) any {
	switch typ {
	case typeastz.TypString, typeastz.TypAny, typeastz.TypTime:
		return ""
	case typeastz.TypNumber:
		return 0
	case typeastz.TypBoolean:
		return false
	}

	// Array: Array<T>
	if strings.HasPrefix(typ, "Array<") && strings.HasSuffix(typ, ">") {
		elemTyp := strings.TrimSuffix(strings.TrimPrefix(typ, "Array<"), ">")
		return []any{SampleFromType(elemTyp, tdfs, visited)}
	}

	// Array: T[]
	if strings.HasSuffix(typ, "[]") {
		elemTyp := strings.TrimSuffix(typ, "[]")
		return []any{SampleFromType(elemTyp, tdfs, visited)}
	}

	// Record: Record<K, V>
	if strings.HasPrefix(typ, "Record<") && strings.HasSuffix(typ, ">") {
		return map[string]any{"key": ""}
	}

	// Embedded JSON: i6JsonEmbedded<T>
	if strings.HasPrefix(typ, "i6JsonEmbedded<") && strings.HasSuffix(typ, ">") {
		elemTyp := strings.TrimSuffix(strings.TrimPrefix(typ, "i6JsonEmbedded<"), ">")
		return SampleFromType(elemTyp, tdfs, visited)
	}

	// Lookup named struct / object in Typedefs
	if tdfs != nil {
		if innerTd, ok := tdfs[typ]; ok {
			if visited[typ] {
				return map[string]any{}
			}
			visited[typ] = true
			defer delete(visited, typ)
			return SampleFromTypedef(innerTd, tdfs, visited)
		}
	}

	return ""
}

// IndexTypedefs creates a name-to-Typedef lookup map.
func IndexTypedefs(tdfs *typeastz.Typedefs) map[string]*typeastz.Typedef {
	if tdfs == nil {
		return nil
	}
	m := make(map[string]*typeastz.Typedef)
	for _, td := range tdfs.All() {
		if td != nil && td.Head != nil && td.Head.Name != "" {
			m[td.Head.Name] = td
		}
	}
	return m
}

// ToPythonLiteral formats an in-memory sample value into a valid Python literal string.
func ToPythonLiteral(v any) string {
	if v == nil {
		return "None"
	}
	switch val := v.(type) {
	case string:
		return fmt.Sprintf("%q", val)
	case int, int8, int16, int32, int64, uint, uint8, uint16, uint32, uint64:
		return fmt.Sprintf("%d", val)
	case float32, float64:
		return fmt.Sprintf("%v", val)
	case bool:
		if val {
			return "True"
		}
		return "False"
	case []any:
		var items []string
		for _, item := range val {
			items = append(items, ToPythonLiteral(item))
		}
		return "[" + strings.Join(items, ", ") + "]"
	case map[string]any:
		if len(val) == 0 {
			return "{}"
		}
		keys := slices.Collect(maps.Keys(val))
		slices.Sort(keys)
		var pairs []string
		for _, k := range keys {
			pairs = append(pairs, fmt.Sprintf("%q: %s", k, ToPythonLiteral(val[k])))
		}
		return "{" + strings.Join(pairs, ", ") + "}"
	default:
		return `""`
	}
}

