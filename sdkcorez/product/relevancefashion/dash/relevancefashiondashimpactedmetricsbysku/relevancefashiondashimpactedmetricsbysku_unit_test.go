package relevancefashiondashimpactedmetricsbysku_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashimpactedmetricsbysku"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionDashImpactedMetricsBySku(t *testing.T) {
	cat := "Footwear"
	fn := &relevancefashiondashimpactedmetricsbysku.Func{
		Req: &relevancefashiondashimpactedmetricsbysku.Req{
			Input: &relevancefashiondashimpactedmetricsbysku.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
				Params: &relevancefashiondashimpactedmetricsbysku.Params{
					MinYearMonth: "2026-07",
					MaxYearMonth: "2026-11",
				},
			},
			Partitions: &relevancefashiondashimpactedmetricsbysku.ReqPartitions{
				StoreId: "store_123",
			},
		},
		Resp: &relevancefashiondashimpactedmetricsbysku.Resp{
			Output: &relevancefashiondashimpactedmetricsbysku.RespOutput{
				Results: relevancefashiondashimpactedmetricsbysku.Result{
					Rows: []*relevancefashiondashimpactedmetricsbysku.Row{
						{
							SkuId:            "SKU_BOOTS_01",
							ShowcaseCategory: &cat,
							Description:      "Leather Chelsea Boots",
							Recomendations:   3200,
							Clicks:           280,
							CartAdds:         90,
							Purchases:        45,
							Revenue:          4500.00,
							Participation:    0.18,
							ConversionRate:   0.1607,
							EngagementRate:   0.0875,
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
		require.Equal(t, "relevance-fashion-dash-impacted-metrics-by-sku", spec.Id)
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
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashimpactedmetricsbysku.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.Output.Results.Rows, 1)
		require.Equal(t, "SKU_BOOTS_01", fnCopy.Resp.Output.Results.Rows[0].SkuId)
		require.Equal(t, 4500.00, fnCopy.Resp.Output.Results.Rows[0].Revenue)
	})
}
