package dashnav

import (
	"reflect"

	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// GetDataset retrieves the lakedsz.Dataset from an analytical function's schema data refs.
func GetDataset(fn sdkfuncz.Func) lakedsz.Dataset {
	refs := fn.SdkFuncDataRefs()
	field := navz.GetField(refs.Input, "dataset")
	return *field.(*lakedsz.Dataset)
}

// SetDataset assigns the lakedsz.Dataset into the function's schema data refs.
func SetDataset(fn sdkfuncz.Func, ds lakedsz.Dataset) {
	navz.SetField(fn.SdkFuncDataRefs().Input, ds, "dataset")
}

// GetPartitions extracts the partition key-value map from an analytical function.
func GetPartitions(fn sdkfuncz.Func) map[string]string {
	obj := fn.SdkFuncDataRefs().Partitions.Object(true)
	if obj == nil {
		return nil
	}
	res := make(map[string]string, len(obj))
	for k := range obj {
		if f := navz.GetField(fn.SdkFuncDataRefs().Partitions, k); f != nil {
			if strPtr, ok := f.(*string); ok && strPtr != nil && *strPtr != "" {
				res[k] = *strPtr
			}
		}
	}
	return res
}

// GetParams extracts dynamic parameter arguments from an analytical function.
func GetParams(fn sdkfuncz.Func) any {
	return extractParams(navz.Nav(fn.SdkFuncDataRefs().Input, "params"))
}

// GetDashName resolves the named query identifier for an analytical function.
func GetDashName(fn sdkfuncz.Func) string {
	spec := fn.SdkFuncSpec()
	if spec.Id == "dash-query" {
		if f := navz.GetField(fn.SdkFuncDataRefs().Input, "dash_name"); f != nil {
			if strPtr, ok := f.(*string); ok && strPtr != nil && *strPtr != "" {
				return *strPtr
			}
		}
	}
	return spec.Id
}

// GetTable resolves the analytical table name or path for an analytical function.
func GetTable(fn sdkfuncz.Func) string {
	return fn.SdkFuncSpec().Table
}

func extractParams(s *schemaz.Schema) any {
	if s == nil {
		return nil
	}
	if s.Field != nil {
		f := s.Field()
		if f == nil {
			return nil
		}
		rv := reflect.ValueOf(f)
		if rv.Kind() == reflect.Pointer {
			if rv.IsNil() {
				return nil
			}
			return rv.Elem().Interface()
		}
		return f
	}
	if s.Object != nil {
		obj := s.Object(true)
		if obj == nil {
			return nil
		}
		m := make(map[string]any, len(obj))
		for k, child := range obj {
			if val := extractParams(child); val != nil {
				m[k] = val
			}
		}
		return m
	}
	return nil
}
