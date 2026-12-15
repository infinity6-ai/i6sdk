package infernav

import (
	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

// GetDataset retrieves the lakedsz.Dataset from an inference function's schema data refs.
func GetDataset(refs *inferfuncz.InferDataRefs) lakedsz.Dataset {
	return *navz.GetField(refs.Input, "dataset").(*lakedsz.Dataset)
}

// SetDataset assigns the lakedsz.Dataset into the function's schema data refs.
func SetDataset(refs *inferfuncz.InferDataRefs, ds lakedsz.Dataset) {
	navz.SetField(refs.Input, ds, "dataset")
}

// GetPartitions extracts the partition key-value map from an inference function's schema data refs.
func GetPartitions(refs *inferfuncz.InferDataRefs) map[string]string {
	partitions := refs.Partitions
	if partitions == nil {
		return nil
	}
	obj := partitions.Object(true)
	res := make(map[string]string, len(obj))
	for k, v := range obj {
		f := navz.GetField(v)
		if strPtr, ok := f.(*string); ok && *strPtr != "" {
			res[k] = *strPtr
		}
	}
	return res
}

// GetParams retrieves the params schema node from an inference function's schema data refs.
func GetParams(refs *inferfuncz.InferDataRefs) *schemaz.Schema {
	return navz.Nav(refs.Input, "params")
}

// GetLimit extracts the candidate limit from the params schema, falling back to defaultLimit if <= 0.
func GetLimit(refs *inferfuncz.InferDataRefs, defaultLimit int) int {
	field := navz.GetField(refs.Input, "params", "limit")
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
