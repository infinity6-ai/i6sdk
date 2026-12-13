package relevancefashiondashimpactedmetricsbyshowcasecategory_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashimpactedmetricsbyshowcasecategory"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionDashImpactedMetricsByShowcaseCategory(t *testing.T) {
	cat := "Jeans"
	fn := &relevancefashiondashimpactedmetricsbyshowcasecategory.Func{
		Req: &relevancefashiondashimpactedmetricsbyshowcasecategory.Req{
			Input: &relevancefashiondashimpactedmetricsbyshowcasecategory.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
				Params: &relevancefashiondashimpactedmetricsbyshowcasecategory.Params{
					MinYearMonth: "2026-07",
					MaxYearMonth: "2026-11",
				},
			},
			Partitions: &relevancefashiondashimpactedmetricsbyshowcasecategory.ReqPartitions{
				StoreId: "store_123",
			},
		},
		Resp: &relevancefashiondashimpactedmetricsbyshowcasecategory.Resp{
			Output: &relevancefashiondashimpactedmetricsbyshowcasecategory.RespOutput{
				Results: relevancefashiondashimpactedmetricsbyshowcasecategory.Result{
					Rows: []*relevancefashiondashimpactedmetricsbyshowcasecategory.Row{
						{
							ShowcaseCategory: &cat,
							Recomendations:   5000,
							Clicks:           450,
							CartAdds:         120,
							Purchases:        60,
							Revenue:          3600.00,
							Participation:    0.25,
							ConversionRate:   0.1333,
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
		require.Equal(t, "relevance-fashion-dash-impacted-metrics-by-showcase-category", spec.Id)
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
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashimpactedmetricsbyshowcasecategory.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.Output.Results.Rows, 1)
		require.Equal(t, "Jeans", *fnCopy.Resp.Output.Results.Rows[0].ShowcaseCategory)
		require.Equal(t, 3600.00, fnCopy.Resp.Output.Results.Rows[0].Revenue)
	})
}
