package apicollectionz

import (
	"reflect"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// ProduceSample traverses an Api, Func, or Schema and returns a sample representation
// filled with zero-values suitable for documentation and Monaco editor pre-fill:
// - string: ""
// - numbers (int, float, uint): 0
// - bool: false
// - array/slice: exactly 1 element populated recursively
// - map: exactly 1 key-value pair populated recursively
// - object/struct: all defined fields populated recursively
func ProduceSample(target any) any {
	switch v := target.(type) {
	case sdkfuncz.Func:
		refs := v.SdkFuncDataRefs()
		if refs == nil {
			return nil
		}
		return filterNilMap(map[string]any{
			"input":      ProduceSample(refs.Input),
			"partitions": ProduceSample(refs.Partitions),
		})

	case apiz.Api:
		refs := v.ApiDataRefs()
		if refs == nil {
			return nil
		}
		return filterNilMap(map[string]any{
			"params":  ProduceSample(refs.PathParams),
			"query":   ProduceSample(refs.QueryParams),
			"headers": ProduceSample(refs.ReqHeaders),
			"payload": ProduceSample(refs.ReqBody),
		})

	case *schemaz.Schema:
		if v == nil {
			return nil
		}
		if v.Object != nil {
			m := make(map[string]any)
			for k, child := range v.Object(false) {
				m[k] = ProduceSample(child)
			}
			return m
		}
		if v.Array != nil {
			if arr := v.Array(); arr != nil && arr.Get != nil {
				return []any{ProduceSample(arr.Get(0, false))}
			}
			return []any{}
		}
		if v.UrlValue != nil {
			return ""
		}
		if v.UrlValues != nil {
			return []string{""}
		}
		if v.Field != nil {
			return sampleFromField(v.Field())
		}
	}
	return nil
}

// ProduceFuncSample populates the Func's Req structs and returns a sample map for documentation.
func ProduceFuncSample(fn sdkfuncz.Func) map[string]any {
	res, _ := ProduceSample(fn).(map[string]any)
	return res
}

// ProduceApiSample populates the Api's Req structs and returns a sample map for documentation.
func ProduceApiSample(api apiz.Api) map[string]any {
	res, _ := ProduceSample(api).(map[string]any)
	return res
}

func sampleFromField(ptr any) any {
	if ptr == nil {
		return ""
	}
	t := reflect.TypeOf(ptr)
	if t.Kind() != reflect.Ptr {
		return ""
	}
	switch t.Elem().Kind() {
	case reflect.Bool:
		return false
	case reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32, reflect.Int64,
		reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uint64,
		reflect.Float32, reflect.Float64:
		return 0
	case reflect.Map:
		return map[string]any{"key": ""}
	default:
		return ""
	}
}

func filterNilMap(m map[string]any) map[string]any {
	out := make(map[string]any)
	for k, v := range m {
		if v != nil {
			out[k] = v
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}
