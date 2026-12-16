package relevancefashioninferfbt

import (
	"context"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferspeczv2"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

type Sku struct {
	// SKU identifier.
	SkuId string `json:"sku_id"`
}

type Params struct {
	// Session identifier.
	SessionId string `json:"session_id,omitempty"`
	// User identifier.
	UserId string `json:"user_id,omitempty"`
	// Target SKUs to find matches for.
	Skus []*Sku `json:"skus"`
	// Optional maximum number of candidates.
	Limit int `json:"limit,omitempty"`
}

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Recommendation request parameters.
	Params *Params `json:"params,omitempty"`
}

type ReqPartitions struct {
	// Store identifier.
	StoreId string `json:"store_id"`
	// Model version partition.
	Version string `json:"version,omitempty"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type Result struct {
	// Result rating.
	Rating float64 `json:"rating"`
	// Matching SKUs.
	Skus []*Sku `json:"skus"`
}

type PreSelect struct {
	// Recommendation generation identifier.
	RecId string `json:"rec_id"`
	// Raw model recommendation results.
	Results []*Result `json:"results"`
}

type PostSelect struct {
	// Recommendation generation identifier.
	RecId string `json:"rec_id"`
	// Raw candidate results evaluated by the model.
	Results []*Result `json:"results,omitempty"`
	// Selected SKU IDs displayed to the user.
	SelectedSkuIds []string `json:"selected_sku_ids,omitempty"`
	// Recommendation SKU IDs filtered out due to inventory or business rules.
	UnavailableSkuIds []string `json:"unavailable_sku_ids,omitempty"`
	// Showcase-level display enrich metadata.
	Enrich any `json:"enrich,omitempty"`
}

type RespOutput struct {
	// Recommendation generation identifier.
	RecId string `json:"rec_id"`
	// Post-select showcase presentation data.
	PostSelect *PostSelect `json:"post_select,omitempty"`
}

type Resp struct {
	PreSelect  *PreSelect  `json:"pre_select,omitempty"`
	PostSelect *PostSelect `json:"post_select,omitempty"`
	Output     *RespOutput `json:"output,omitempty"`
}

// Get Frequently Bought Together
// Infers the SKUs frequently bought together with the given SKUs for a store.
type Func struct {
	inferfuncz.UnimplementedInferFunc `json:"-"`
	Req                               *Req  `json:"req,omitempty"`
	Resp                              *Resp `json:"resp,omitempty"`
}

func (d *Func) InferSpec() inferfuncz.InferSpec {
	return inferfuncz.InferSpec{
		ModelId:  "relevance-fashion-fbt",
		Version:  "v1",
		EventApi: "ingest-stream-relevance-fashion-event",
	}
}

func (d *Func) InferSpecV2() inferspeczv2.InferSpec {
	return inferspeczv2.InferSpec{
		ModelId:    "relevance-fashion-fbt",
		Version:    "v1",
		EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
	}
}

func (d *Func) InferDataRefsV2() *inferspeczv2.InferDataRefs {
	v1 := d.InferDataRefs()
	var params *schemaz.Schema
	if v1 != nil && v1.Input != nil && v1.Input.Object != nil {
		obj := v1.Input.Object(true) // Pass read=true since we just need schema structure
		if p, ok := obj["params"]; ok {
			params = p
		}
	}
	return &inferspeczv2.InferDataRefs{
		Partitions: v1.Partitions,
		Params:     params,
		PreSelect:  v1.PreSelect,
		PostSelect: v1.PostSelect,
	}
}

type RelevanceFashionInferFbtV1Id struct{}

func (RelevanceFashionInferFbtV1Id) RelevanceFashionInferFbtV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionInferFbtV1 not implemented: run 'go generate ./...'")
}
