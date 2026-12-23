package relevancefashiondashdisplaymetricsstatus_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashdisplaymetricsstatus"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionDashDisplayMetricsStatus(t *testing.T) {
	fn := &relevancefashiondashdisplaymetricsstatus.Func{
		Req: &relevancefashiondashdisplaymetricsstatus.Req{
			Input: &relevancefashiondashdisplaymetricsstatus.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
				Params: &relevancefashiondashdisplaymetricsstatus.Params{
					MinYearMonth: "2026-07",
					MaxYearMonth: "2026-11",
				},
			},
			Partitions: &relevancefashiondashdisplaymetricsstatus.ReqPartitions{
				StoreId: "store_123",
			},
		},
		Resp: &relevancefashiondashdisplaymetricsstatus.Resp{
			Output: &relevancefashiondashdisplaymetricsstatus.RespOutput{
				Results: relevancefashiondashdisplaymetricsstatus.Result{
					Rows: []*relevancefashiondashdisplaymetricsstatus.Row{
						{
							SrcDisplayId:        "disp_home_hero",
							RecRaws:             10000,
							RecShows:            8500,
							Clicks:              1200,
							CartAdds:            350,
							Purchases:           150,
							Revenue:             7500.00,
							UniqueSessions:      4200,
							LastDisplayActivity: "2026-11-20T15:04:05Z",
							Ctr:                 ptr(0.1412),
							ConversionRate:      ptr(0.1250),
							Uplift:              ptr(0.185),
							UpliftColor:         "green",
						},
					},
				},
			},
		},
	}

	t.Run("Implements DashFunc interface", func(t *testing.T) {
		var dashFn dashfuncz.DashFunc = fn
		require.NotNil(t, dashFn)
	})

	t.Run("DashSpec matches expected values", func(t *testing.T) {
		spec := fn.DashSpec()
		require.Equal(t, "relevance-fashion-dash-display-metrics-status", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, "results.relevance-fashion-store-dash", spec.Table)
	})

	t.Run("DashDataRefs resolves all three nodes", func(t *testing.T) {
		refs := fn.DashDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Partitions)
		require.NotNil(t, refs.Output)
	})

	t.Run("JSON serialization roundtrip works", func(t *testing.T) {
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashdisplaymetricsstatus.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.Output.Results.Rows, 1)
		require.Equal(t, "disp_home_hero", fnCopy.Resp.Output.Results.Rows[0].SrcDisplayId)
		require.Equal(t, 7500.00, fnCopy.Resp.Output.Results.Rows[0].Revenue)
	})
}

func TestUnitRelevanceFashionDashDisplayMetricsStatusNullRates(t *testing.T) {
	row := jsonz.MustCopy(map[string]any{"src_display_id": "d1", "ctr": nil, "conversion_rate": nil, "uplift": nil}, &relevancefashiondashdisplaymetricsstatus.Row{})
	require.Nil(t, row.Ctr)
	require.Nil(t, row.ConversionRate)
	require.Nil(t, row.Uplift)
	out := *jsonz.MustCopy(row, &map[string]any{})
	require.Contains(t, out, "uplift")
	require.Nil(t, out["uplift"])
}

func ptr(v float64) *float64 { return &v }
