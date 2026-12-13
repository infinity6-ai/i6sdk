// Package dashzquery provides legacy untyped analytical SQL query sdkfuncs.
//
// Deprecated: dashzquery is deprecated and will be removed. sdkgov2 gets rid of
// dashzquery in favor of sdkgov2/dash.Client.Run(ctx, opts).
package dashzquery

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Named query identifier within the analytical dashboard table.
	DashName string `json:"dash_name"`
	// Optional dynamic query parameter values.
	Params map[string]any `json:"params,omitempty"`
}

type ReqPartitions struct {
	// Partition values for filtering the analytical query.
	Partitions map[string]string `json:"partitions,omitempty"`
	// Store or domain partition identifier.
	StoreId string `json:"store_id,omitempty"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
	// Analytical query result rows.
	Rows []any `json:"rows,omitempty"`
	// Raw hydrated analytical results.
	Results any `json:"results,omitempty"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Dash Query
// Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
//
// Deprecated: dashzquery.Func is deprecated and will be removed. sdkgov2 gets rid of
// dashzquery in favor of executing arbitrary queries directly via sdkgov2/dash.Client.Run(ctx, opts).
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:      "dash-query",
		Version: "v1",
		Typ:     sdkfuncz.TypClientQuery,
	}
}

type DashQueryId struct{}

func (DashQueryId) DashQuery(ctx context.Context, fn *Func) (int, error) {
	panic("DashQuery not implemented: run 'go generate ./...'")
}
