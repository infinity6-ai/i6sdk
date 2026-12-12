package dashnav

import (
	"fmt"
	"reflect"

	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// GetDataset retrieves the lakedsz.Dataset from an analytical function's schema data refs.
func GetDataset(fn sdkfuncz.Func) (lakedsz.Dataset, error) {
	if fn == nil {
		return lakedsz.Dataset{}, fmt.Errorf("dashnav: fn cannot be nil")
	}
	refs := fn.SdkFuncDataRefs()
	if refs == nil || refs.Input == nil {
		return lakedsz.Dataset{}, fmt.Errorf("dashnav: refs.Input is nil")
	}

	field := navz.GetField(refs.Input, "dataset")
	if field == nil {
		return lakedsz.Dataset{}, fmt.Errorf("dashnav: dataset field not found in schema")
	}

	switch v := field.(type) {
	case *lakedsz.Dataset:
		if v == nil {
			return lakedsz.Dataset{}, fmt.Errorf("dashnav: dataset pointer is nil")
		}
		if v.String() == "" {
			return lakedsz.Dataset{}, fmt.Errorf("dashnav: dataset is empty")
		}
		return *v, nil
	case interface{ String() string }:
		str := v.String()
		if str == "" {
			return lakedsz.Dataset{}, fmt.Errorf("dashnav: dataset is empty")
		}
		var ds lakedsz.Dataset
		if err := checked.Set(&ds, str); err != nil {
			return lakedsz.Dataset{}, fmt.Errorf("dashnav: invalid dataset %q: %w", str, err)
		}
		return ds, nil
	default:
		str := fmt.Sprint(field)
		if str == "" || str == "<nil>" {
			return lakedsz.Dataset{}, fmt.Errorf("dashnav: dataset is empty")
		}
		var ds lakedsz.Dataset
		if err := checked.Set(&ds, str); err != nil {
			return lakedsz.Dataset{}, fmt.Errorf("dashnav: invalid dataset %q: %w", str, err)
		}
		return ds, nil
	}
}

// SetDataset assigns the lakedsz.Dataset on an analytical function's schema data refs,
// automatically allocating required intermediate request envelopes.
func SetDataset(fn sdkfuncz.Func, ds lakedsz.Dataset) (err error) {
	if fn == nil {
		return fmt.Errorf("dashnav: fn cannot be nil")
	}
	refs := fn.SdkFuncDataRefs()
	if refs == nil || refs.Input == nil {
		return fmt.Errorf("dashnav: refs.Input is nil")
	}

	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("dashnav: failed to set dataset: %v", r)
		}
	}()

	navz.SetField(refs.Input, ds, "dataset")
	return nil
}

// GetPartitions extracts the partition key-value map from an analytical function.
func GetPartitions(fn sdkfuncz.Func) (map[string]string, error) {
	if fn == nil {
		return nil, fmt.Errorf("dashnav: fn cannot be nil")
	}
	refs := fn.SdkFuncDataRefs()
	if refs == nil || refs.Partitions == nil || refs.Partitions.Object == nil {
		return nil, nil
	}
	obj := refs.Partitions.Object(true)
	if obj == nil {
		return nil, nil
	}
	res := make(map[string]string, len(obj))
	for k := range obj {
		f := navz.GetField(refs.Partitions, k)
		if f != nil {
			if strPtr, ok := f.(*string); ok && strPtr != nil && *strPtr != "" {
				res[k] = *strPtr
			} else {
				str := fmt.Sprint(f)
				if str != "" && str != "<nil>" {
					res[k] = str
				}
			}
		}
	}
	return res, nil
}

// GetParams extracts dynamic parameter arguments from an analytical function.
func GetParams(fn sdkfuncz.Func) (any, error) {
	if fn == nil {
		return nil, fmt.Errorf("dashnav: fn cannot be nil")
	}
	refs := fn.SdkFuncDataRefs()
	if refs == nil || refs.Input == nil {
		return nil, nil
	}
	paramsSchema := navz.Nav(refs.Input, "params")
	if paramsSchema == nil {
		return nil, nil
	}
	return extractParams(paramsSchema), nil
}

// GetDashName resolves the named query identifier for an analytical function.
func GetDashName(fn sdkfuncz.Func) string {
	if fn == nil {
		return ""
	}
	spec := fn.SdkFuncSpec()
	if spec.Id == "dash-query" {
		refs := fn.SdkFuncDataRefs()
		if refs != nil && refs.Input != nil {
			if f := navz.GetField(refs.Input, "dash_name"); f != nil {
				str := fmt.Sprint(f)
				if str != "" && str != "<nil>" {
					return str
				}
			}
		}
	}
	return spec.Id
}

// GetTable resolves the analytical table name or path for an analytical function.
func GetTable(fn sdkfuncz.Func) string {
	if fn == nil {
		return ""
	}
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
