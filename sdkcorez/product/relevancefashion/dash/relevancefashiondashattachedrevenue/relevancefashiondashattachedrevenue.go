package relevancefashiondashattachedrevenue

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
)

type Params struct {
	// First year-month of period (e.g. 2026-07).
	MinYearMonth string `json:"min_year_month"`
	// Last year-month of period (e.g. 2026-11).
	MaxYearMonth string `json:"max_year_month"`
}

type Row struct {
	// Revenue attached to recommendations.
	AttachedRevenue float64 `json:"attached_revenue"`
	// Number of purchases attached to recommendations.
	AttachedPurchases float64 `json:"attached_purchases"`
	// Number of distinct SKUs attached to recommendations.
	AttachedSkus float64 `json:"attached_skus"`
	// Average ticket value for attached purchases.
	AvgTicket float64 `json:"avg_ticket"`
}

type Result struct {
	// Result rows.
	Rows []*Row `json:"rows"`
}

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Query params.
	Params *Params `json:"params,omitempty"`
}

type ReqPartitions struct {
	// Store identifier.
	StoreId string `json:"store_id"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
	// Query results.
	Results Result `json:"results"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Get Attached Revenue
// Gets the revenue attached to recommendations for a store and period.
type Func struct {
	dashfuncz.UnimplementedDashFunc `json:"-"`
	Req                             *Req  `json:"req,omitempty"`
	Resp                            *Resp `json:"resp,omitempty"`
}

func (d *Func) DashSpec() dashfuncz.DashSpec {
	return dashfuncz.DashSpec{
		Id:      "relevance-fashion-dash-attached-revenue",
		Version: "v1",
		Table:   "results.relevance-fashion-store-dash",
	}
}

type RelevanceFashionDashAttachedRevenueV1Id struct{}

func (RelevanceFashionDashAttachedRevenueV1Id) RelevanceFashionDashAttachedRevenueV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionDashAttachedRevenueV1 not implemented: run 'go generate ./...'")
}
