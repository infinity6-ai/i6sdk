package dashnav

import (
	"fmt"
	"reflect"

	"github.com/infinity6-ai/gox/schemaz/navz"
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
	s := navz.Nav(fn.SdkFuncDataRefs().Input, "params")
	if s == nil {
		return nil
	}
	if s.Object != nil && s.Field != nil {
		panic("dashnav: params schema cannot be both Object and Field")
	}
	if s.Object != nil {
		obj := s.Object(true)
		if obj == nil {
			return nil
		}
		m := make(map[string]any, len(obj))
		for k, child := range obj {
			f := child.Field()
			rv := reflect.ValueOf(f)
			v := rv.Elem().Interface()
			m[k] = v
		}
		return m
	}
	if s.Field != nil {
		if f := s.Field(); f != nil {
			rv := reflect.ValueOf(f)
			if rv.Kind() == reflect.Pointer && !rv.IsNil() {
				return rv.Elem().Interface()
			}
			return f
		}
		return nil
	}
	panic(fmt.Sprintf("dashnav: params schema must have Object or Field, got %s", s.Type()))
}
// GetDashName resolves the named query identifier for an analytical function.
func GetDashName(fn sdkfuncz.Func) string {
	return fn.SdkFuncSpec().Id
}

// GetTable resolves the analytical table name or path for an analytical function.
func GetTable(fn sdkfuncz.Func) string {
	return fn.SdkFuncSpec().Table
}
