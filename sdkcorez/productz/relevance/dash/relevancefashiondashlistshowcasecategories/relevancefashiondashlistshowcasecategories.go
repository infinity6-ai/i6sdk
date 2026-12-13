// Package relevancefashiondashlistshowcasecategories provides legacy analytical SQL query sdkfuncs.
//
// Deprecated: This package is deprecated in favor of sdkcorez/product/relevancefashion/dash/relevancefashiondashlistshowcasecategories.
package relevancefashiondashlistshowcasecategories

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type Row struct {
	// Showcase category name.
	ShowcaseCategory *string `json:"showcase_category"`
}

type Result struct {
	// Result rows.
	Rows []*Row `json:"rows"`
}

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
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

// List Showcase Categories
// Lists the showcase categories of a store.
//
// Deprecated: Func is deprecated and will be removed. Use sdkcorez/product/relevancefashion/dash/relevancefashiondashlistshowcasecategories.Func instead.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Version: "v1",
		Typ:     sdkfuncz.TypClientQuery,
		Table:   "results.relevance-fashion-store-dash",
	}
}

type RelevanceFashionDashListShowcaseCategoriesV1Id struct{}

func (RelevanceFashionDashListShowcaseCategoriesV1Id) RelevanceFashionDashListShowcaseCategoriesV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionDashListShowcaseCategoriesV1 not implemented: run 'go generate ./...'")
}
