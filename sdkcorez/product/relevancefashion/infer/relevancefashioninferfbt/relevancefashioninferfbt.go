package relevancefashioninferfbt

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

type Sku struct {
	// SKU identifier.
	SkuId string `json:"sku_id"`
}

type Input struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
}

type Partitions struct {
	// Store identifier.
	StoreId string `json:"store_id"`
	// Model version partition.
	Version string `json:"version,omitempty"`
}

type Params struct {
	// Session identifier.
	SessionId string `json:"session_id,omitempty"`
	// User identifier.
	UserId string `json:"user_id,omitempty"`
	// Showcase or display identifier.
	DisplayId string `json:"display_id,omitempty"`
	// Target SKUs to find matches for.
	Skus []*Sku `json:"skus"`
	// Optional maximum number of candidates.
	MaxResults int `json:"max_results,omitempty"`
}

type Req struct {
	Input      *Input      `json:"input,omitempty"`
	Partitions *Partitions `json:"partitions,omitempty"`
	Params     *Params     `json:"params,omitempty"`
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
	// Selected SKU IDs displayed to the user.
	SelectedSkuIds []string `json:"selected_sku_ids,omitempty"`
	// Recommendation SKU IDs filtered out due to inventory or business rules.
	UnavailableSkuIds []string `json:"unavailable_sku_ids,omitempty"`
	// Showcase-level display enrich metadata.
	Enrich any `json:"enrich,omitempty"`
}

type Output struct {
	// Raw model recommendation predictions.
	PreSelect *PreSelect `json:"pre_select,omitempty"`
	// Post-select showcase presentation data.
	PostSelect *PostSelect `json:"post_select,omitempty"`
}

type Resp struct {
	Output *Output `json:"output,omitempty"`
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
		ModelId:    "relevance-fashion-fbt",
		Version:    "v1",
		EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
	}
}

type RelevanceFashionInferFbtV1Id struct{}

func (RelevanceFashionInferFbtV1Id) RelevanceFashionInferFbtV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionInferFbtV1 not implemented: run 'go generate ./...'")
}
