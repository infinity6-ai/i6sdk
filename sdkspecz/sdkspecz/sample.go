package sdkspecz

import (
	"reflect"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferspeczv2"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// Sample produces an empty documentation sample value from an Api, SdkFunc, or Schema.
func Sample(target any) any {
	switch v := target.(type) {
	case sdkfuncz.Func:
		refs := v.SdkFuncDataRefs()
		if refs == nil {
			return nil
		}
		return filterNilMap(map[string]any{
			"input":      Sample(refs.Input),
			"partitions": Sample(refs.Partitions),
		})

	case dashfuncz.DashFunc:
		refs := v.DashDataRefs()
		if refs == nil {
			return nil
		}
		return filterNilMap(map[string]any{
			"input":      Sample(refs.Input),
			"partitions": Sample(refs.Partitions),
		})

	case inferfuncz.InferFunc:
		refs := v.InferDataRefs()
		if refs == nil {
			return nil
		}
		return filterNilMap(map[string]any{
			"input":      Sample(refs.Input),
			"partitions": Sample(refs.Partitions),
		})

	case inferspeczv2.InferFunc:
		refs := v.InferDataRefsV2()
		if refs == nil {
			return nil
		}
		res := map[string]any{
			"partitions": Sample(refs.Partitions),
		}
		if refs.Params != nil {
			res["params"] = Sample(refs.Params)
		}
		return filterNilMap(res)

	case apiz.Api:
		refs := v.ApiDataRefs()
		if refs == nil {
			return nil
		}
		return filterNilMap(map[string]any{
			"params":  Sample(refs.PathParams),
			"query":   Sample(refs.QueryParams),
			"headers": Sample(refs.ReqHeaders),
			"payload": Sample(refs.ReqBody),
		})

	case *schemaz.Schema:
		if v == nil {
			return nil
		}
		if v.Object != nil {
			m := make(map[string]any)
			for k, child := range v.Object(false) {
				m[k] = Sample(child)
			}
			return m
		}
		if v.Array != nil {
			if arr := v.Array(); arr != nil && arr.Get != nil {
				return []any{Sample(arr.Get(0, false))}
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

func sampleFromField(ptr any) any {
	if ptr == nil {
		return ""
	}
	if s, ok := ptr.(interface{ Schema() *schemaz.Schema }); ok {
		return Sample(s.Schema())
	}
	t := reflect.TypeOf(ptr)
	if t.Kind() != reflect.Ptr {
		return ""
	}
	elem := t.Elem()
	if elem.Kind() == reflect.Struct {
		inst := reflect.New(elem).Interface()
		if s, ok := inst.(interface{ Schema() *schemaz.Schema }); ok {
			return Sample(s.Schema())
		}
	}
	switch elem.Kind() {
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
