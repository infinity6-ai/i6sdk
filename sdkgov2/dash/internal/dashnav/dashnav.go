package dashnav

import (
	"fmt"
	"reflect"

	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
)

// GetDataset retrieves the lakedsz.Dataset from an analytical function's schema data refs.
func GetDataset(refs *dashfuncz.DashDataRefs) lakedsz.Dataset {
	return *navz.GetField(refs.Input, "dataset").(*lakedsz.Dataset)
}

// SetDataset assigns the lakedsz.Dataset into the function's schema data refs.
func SetDataset(refs *dashfuncz.DashDataRefs, ds lakedsz.Dataset) {
	navz.SetField(refs.Input, ds, "dataset")
}

// GetPartitions extracts the partition key-value map from an analytical function's schema data refs.
func GetPartitions(refs *dashfuncz.DashDataRefs) map[string]string {
	obj := refs.Partitions.Object(true)
	res := make(map[string]string, len(obj))
	for k := range obj {
		f := navz.GetField(refs.Partitions, k)
		if strPtr, ok := f.(*string); ok && *strPtr != "" {
			res[k] = *strPtr
		}
	}
	return res
}

// GetParams extracts dynamic parameter arguments from an analytical function's schema data refs.
func GetParams(refs *dashfuncz.DashDataRefs) any {
	s := navz.Nav(refs.Input, "params")
	if s == nil {
		return nil
	}
	if s.Object != nil {
		obj := s.Object(true)
		m := make(map[string]any, len(obj))
		for k, child := range obj {
			m[k] = reflect.ValueOf(child.Field()).Elem().Interface()
		}
		return m
	}
	if s.Field != nil {
		return reflect.ValueOf(s.Field()).Elem().Interface()
	}
	panic(fmt.Sprintf("dashnav: params schema must have Object or Field, got %s", s.Type()))
}

// GetDashName resolves the named query identifier from the spec.
func GetDashName(spec dashfuncz.DashSpec) string {
	return spec.Id
}

// GetTable resolves the analytical table name or path from the spec.
func GetTable(spec dashfuncz.DashSpec) string {
	return spec.Table
}
