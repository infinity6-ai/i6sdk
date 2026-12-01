package apicollectionz

import (
	"encoding/json"
	"reflect"
	"strings"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// ProduceSchemaSample traverses a schemaz.Schema, populates the underlying bound struct fields with valid zero-values,
// and returns an empty sample representation suitable for documentation and Monaco editor pre-fill.
// Rules:
// - string: ""
// - numbers (int, float, uint): 0
// - bool: false
// - array/slice: exactly 1 element populated recursively
// - map: exactly 1 key-value pair populated recursively
// - object/struct: all defined fields populated recursively
func ProduceSchemaSample(s *schemaz.Schema, key string) any {
	if s == nil {
		return nil
	}

	// 1. Nested Object (calling Object(false) automatically allocates the underlying struct if nil)
	if s.Object != nil {
		children := s.Object(false)
		if len(children) == 0 {
			return map[string]any{}
		}
		out := make(map[string]any, len(children))
		for k, child := range children {
			out[k] = ProduceSchemaSample(child, k)
		}
		return out
	}

	// 2. Slice / Array (calling arr.Get(0, false) automatically grows slice and instantiates the first element)
	if s.Array != nil {
		arr := s.Array()
		if arr != nil && arr.Get != nil {
			elemSchema := arr.Get(0, false)
			return []any{ProduceSchemaSample(elemSchema, key)}
		}
		return []any{}
	}

	// 3. Single URL value
	if s.UrlValue != nil {
		lowerKey := strings.ToLower(key)
		val := "1"
		if strings.Contains(lowerKey, "dataset") {
			val = "sample-dataset"
		}
		func() {
			defer func() { _ = recover() }()
			s.UrlValue().Parse(val)
		}()
		return ""
	}

	// 4. Multi URL values
	if s.UrlValues != nil {
		func() {
			defer func() { _ = recover() }()
			s.UrlValues().Parse([]string{"1"})
		}()
		return []string{""}
	}

	// 5. Bound struct field
	if s.Field != nil {
		ptr := s.Field()
		return populateFieldSample(ptr, key)
	}

	return nil
}

func populateFieldSample(ptr any, key string) any {
	if ptr == nil {
		return ""
	}

	val := reflect.ValueOf(ptr)
	if val.Kind() != reflect.Ptr || val.IsNil() {
		return ""
	}

	elem := val.Elem()
	elemType := elem.Type()

	switch elemType.Kind() {
	case reflect.Bool:
		elem.SetBool(false)
		return false
	case reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32, reflect.Int64:
		elem.SetInt(0)
		return 0
	case reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uint64:
		elem.SetUint(0)
		return 0
	case reflect.Float32, reflect.Float64:
		elem.SetFloat(0)
		return 0
	case reflect.String:
		elem.SetString("")
		return ""
	case reflect.Map:
		if elem.IsNil() {
			elem.Set(reflect.MakeMap(elemType))
		}
		keyVal := reflect.ValueOf("key")
		elemVal := reflect.Zero(elemType.Elem())
		elem.SetMapIndex(keyVal, elemVal)
		return map[string]any{"key": ""}
	default:
		// Attempt JSON unmarshal for complex/checked types (e.g. lakedsz.Dataset)
		if strings.Contains(strings.ToLower(key), "dataset") {
			_ = json.Unmarshal([]byte(`"sample-dataset"`), ptr)
			return ""
		}
		if err := json.Unmarshal([]byte(`""`), ptr); err == nil {
			return ""
		}
		if err := json.Unmarshal([]byte(`0`), ptr); err == nil {
			return 0
		}
		return ""
	}
}

// ProduceFuncSample populates the Func's Req structs with zero-values and returns a sample map for documentation.
func ProduceFuncSample(fn sdkfuncz.Func) map[string]any {
	refs := fn.SdkFuncDataRefs()
	if refs == nil {
		return nil
	}
	out := make(map[string]any)
	if refs.Input != nil {
		out["input"] = ProduceSchemaSample(refs.Input, "input")
	}
	if refs.Partitions != nil {
		out["partitions"] = ProduceSchemaSample(refs.Partitions, "partitions")
	}
	return out
}

// ProduceApiSample populates the Api's Req structs with zero-values and returns a sample map for documentation.
func ProduceApiSample(api apiz.Api) map[string]any {
	refs := api.ApiDataRefs()
	if refs == nil {
		return nil
	}
	out := make(map[string]any)
	if refs.PathParams != nil {
		out["params"] = ProduceSchemaSample(refs.PathParams, "params")
	}
	if refs.QueryParams != nil {
		out["query"] = ProduceSchemaSample(refs.QueryParams, "query")
	}
	if refs.ReqHeaders != nil {
		out["headers"] = ProduceSchemaSample(refs.ReqHeaders, "headers")
	}
	if refs.ReqBody != nil {
		out["payload"] = ProduceSchemaSample(refs.ReqBody, "payload")
	}
	return out
}
