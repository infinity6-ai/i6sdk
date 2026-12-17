package infernav

import (
	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

// GetDataset retrieves the lakedsz.Dataset from an inference function's schema data refs.
func GetDataset(refs *inferfuncz.InferDataRefs) lakedsz.Dataset {
	if refs == nil || refs.Input == nil {
		return lakedsz.Dataset{}
	}
	f := navz.GetField(refs.Input, "dataset")
	if ptr, ok := f.(*lakedsz.Dataset); ok && ptr != nil {
		return *ptr
	}
	if val, ok := f.(lakedsz.Dataset); ok {
		return val
	}
	return lakedsz.Dataset{}
}

// SetDataset assigns the lakedsz.Dataset into the function's schema data refs.
func SetDataset(refs *inferfuncz.InferDataRefs, ds lakedsz.Dataset) {
	if refs != nil && refs.Input != nil {
		navz.SetField(refs.Input, ds, "dataset")
	}
}

// GetPartitions extracts the partition key-value map from an inference function's schema data refs.
func GetPartitions(refs *inferfuncz.InferDataRefs) map[string]string {
	if refs == nil {
		return nil
	}
	return GetPartitionsFromSchema(refs.Partitions)
}

// GetPartitionsFromSchema extracts the partition key-value map from a schema node.
func GetPartitionsFromSchema(partitions *schemaz.Schema) map[string]string {
	if partitions == nil {
		return nil
	}
	obj := partitions.Object(true)
	res := make(map[string]string, len(obj))
	for k, v := range obj {
		f := navz.GetField(v)
		if strPtr, ok := f.(*string); ok && strPtr != nil && *strPtr != "" {
			res[k] = *strPtr
		} else if strVal, ok := f.(string); ok && strVal != "" {
			res[k] = strVal
		}
	}
	return res
}

// GetParams retrieves the params schema node from an inference function's schema data refs.
func GetParams(refs *inferfuncz.InferDataRefs) *schemaz.Schema {
	if refs == nil {
		return nil
	}
	return refs.Params
}

// GetLimit extracts the candidate limit from the params schema, falling back to defaultLimit if <= 0.
func GetLimit(refs *inferfuncz.InferDataRefs, defaultLimit int) int {
	return GetLimitFromParams(GetParams(refs), defaultLimit)
}

// GetLimitFromParams extracts candidate limit from a params schema node.
func GetLimitFromParams(params *schemaz.Schema, defaultLimit int) int {
	if params == nil {
		return defaultLimit
	}
	field := navz.GetField(params, "limit")
	if ptr, ok := field.(*int); ok && ptr != nil && *ptr > 0 {
		return *ptr
	}
	if val, ok := field.(int); ok && val > 0 {
		return val
	}
	return defaultLimit
}

// SetRecId assigns the recommendation batch rec_id to a schema node if the field exists.
func SetRecId(s *schemaz.Schema, recId string) {
	if s == nil {
		return
	}
	if s.Object != nil {
		obj := s.Object(false)
		if _, ok := obj["rec_id"]; !ok {
			return
		}
	}
	navz.SetField(s, recId, "rec_id")
}

// SetCreatedAt assigns the created_at timestamp to a schema node if the field exists.
func SetCreatedAt(s *schemaz.Schema, createdAt string) {
	if s == nil {
		return
	}
	if s.Object != nil {
		obj := s.Object(false)
		if _, ok := obj["created_at"]; !ok {
			return
		}
	}
	navz.SetField(s, createdAt, "created_at")
}
