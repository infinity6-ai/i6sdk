package infernav

import (
	"encoding/json"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

// Candidate represents a domain-agnostic recommendation candidate item.
type Candidate struct {
	SkuId string  `json:"sku_id"`
	Score float64 `json:"score"`
}

// PreSelectInfo encapsulates extracted candidate predictions prior to business selection.
type PreSelectInfo struct {
	RecId      string      `json:"rec_id"`
	Candidates []Candidate `json:"candidates"`
}

// PostSelectInfo encapsulates surviving items and stockouts post selection (without enrich).
type PostSelectInfo struct {
	RecId             string      `json:"rec_id"`
	SelectedSkus      []Candidate `json:"selected_skus"`
	UnavailableSkuIds []string    `json:"unavailable_sku_ids"`
}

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

// GetParamsJSON formats dynamic parameter arguments directly to JSON string using jsonz.FormatBytes.
func GetParamsJSON(refs *inferfuncz.InferDataRefs) string {
	s := navz.Nav(refs.Input, "params")
	if s == nil {
		return "{}"
	}
	return string(jsonz.MustFormat(s).Bytes())
}

// GetLimit extracts the candidate limit from the params schema, falling back to defaultLimit if <= 0.
func GetLimit(refs *inferfuncz.InferDataRefs, defaultLimit int) int {
	limit := *navz.GetField(refs.Input, "params", "limit").(*int)
	if limit <= 0 {
		return defaultLimit
	}
	return limit
}

// GetSessionId extracts the session identifier from the params schema.
func GetSessionId(refs *inferfuncz.InferDataRefs) string {
	return *navz.GetField(refs.Input, "params", "session_id").(*string)
}

// GetUserId extracts the user identifier from the params schema.
func GetUserId(refs *inferfuncz.InferDataRefs) string {
	return *navz.GetField(refs.Input, "params", "user_id").(*string)
}

// SetRecId assigns the recommendation batch rec_id to a schema node.
func SetRecId(s *schemaz.Schema, recId string) {
	navz.SetField(s, recId, "rec_id")
}

// GetPreSelect extracts candidate scores and rec_id from the PreSelect schema.
func GetPreSelect(refs *inferfuncz.InferDataRefs) PreSelectInfo {
	var info PreSelectInfo
	raw := jsonz.MustFormat(refs.PreSelect).Bytes()
	if len(raw) == 0 {
		return info
	}
	_ = json.Unmarshal(raw, &info)
	return info
}

// GetPostSelect extracts selected SKUs and unavailable SKU IDs from the PostSelect schema.
func GetPostSelect(refs *inferfuncz.InferDataRefs) PostSelectInfo {
	var info PostSelectInfo
	raw := jsonz.MustFormat(refs.PostSelect).Bytes()
	if len(raw) == 0 {
		return info
	}
	_ = json.Unmarshal(raw, &info)
	return info
}
