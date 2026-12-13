package forgedash

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
)

func writeln(sb *strings.Builder, msg string, args ...any) {
	_, err := fmt.Fprintf(sb, msg, args...)
	errorz.Check(err)
	_, err = sb.WriteRune('\n')
	errorz.Check(err)
}

func toSnakeCase(s string) string {
	s = strings.ReplaceAll(s, "-", "_")
	var result strings.Builder
	runes := []rune(s)
	for i := 0; i < len(runes); i++ {
		r := runes[i]
		if unicode.IsUpper(r) {
			if i > 0 && (unicode.IsLower(runes[i-1]) || (i+1 < len(runes) && unicode.IsLower(runes[i+1]))) {
				if runes[i-1] != '_' {
					result.WriteByte('_')
				}
			}
			result.WriteRune(unicode.ToLower(r))
		} else {
			result.WriteRune(r)
		}
	}
	return result.String()
}

// MethodNamePy returns the snake_case method name for a dash function ID in Python.
func MethodNamePy(id string) string {
	clean := strings.TrimPrefix(id, "product-")
	return toSnakeCase(clean)
}

// MethodNameJs returns the camelCase method name for a dash function ID in JavaScript/TypeScript.
func MethodNameJs(id string) string {
	clean := strings.TrimPrefix(id, "product-")
	return camelz.P(clean).C()
}

// HasInputParams returns true if the function's input schema includes a nested 'params' property.
func HasInputParams(fn *forgesdkfunc.SdkFunc) bool {
	if fn.Req.Input.Head == nil {
		return false
	}
	for _, td := range fn.Typedefs.All() {
		if td.Head.Name != fn.Req.Input.Head.Typ || td.Properties == nil {
			continue
		}
		for _, prop := range td.Properties.All() {
			if prop.Name == "params" {
				return true
			}
		}
	}
	return false
}

// ExtractTypedefs extracts the request (<id>Req) and response (<id>Resp) typedefs for analytical dash functions.
func ExtractTypedefs(sdkFuncs []*forgesdkfunc.SdkFunc) typeastz.Typedefs {
	tdfs := typeastz.Typedefs{}
	for _, fn := range sdkFuncs {
		funcId := fn.Spec.CamelId

		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasReq := hasInput || hasPartitions

		if hasReq {
			reqTypedef := typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "object", Name: funcId + "Req", Summary: funcId + " Request"},
				Properties: &typeastz.Tuples{},
			}
			if hasInput {
				reqTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Req.Input.Head.Typ, GoTyp: fn.Req.Input.Head.GoTyp, Name: "input"})
			}
			if hasPartitions {
				reqTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Req.Partitions.Head.Typ, GoTyp: fn.Req.Partitions.Head.GoTyp, Name: "partitions"})
			}
			tdfs.Add(&reqTypedef)
		}

		hasOutput := fn.Resp.Output.Head != nil
		respTypedef := typeastz.Typedef{
			Head:       &typeastz.Tuple{Typ: "object", Name: funcId + "Resp", Summary: funcId + " Response"},
			Properties: &typeastz.Tuples{},
		}
		if hasOutput {
			respTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Resp.Output.Head.Typ, GoTyp: fn.Resp.Output.Head.GoTyp, Name: "output"})
		}
		tdfs.Add(&respTypedef)
	}
	return tdfs
}

// SampleLiteralPy returns the Python literal representation of the sample request envelope.
func SampleLiteralPy(fn *forgesdkfunc.SdkFunc) string {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if fn.Req.Input.Head != nil {
		out["input"] = forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)
	}
	if fn.Req.Partitions.Head != nil {
		out["partitions"] = forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)
	}

	return forgesample.ToPythonLiteral(out)
}

// SampleLiteralJs returns the JSON representation of the sample request envelope.
func SampleLiteralJs(fn *forgesdkfunc.SdkFunc) string {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if fn.Req.Input.Head != nil {
		out["input"] = forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)
	}
	if fn.Req.Partitions.Head != nil {
		out["partitions"] = forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)
	}

	jsBytes, _ := json.Marshal(out)
	return string(jsBytes)
}
