package relevancefashiondashcoverage_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashcoverage"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionDashCoverage(t *testing.T) {
	fn := &relevancefashiondashcoverage.Func{
		Req: &relevancefashiondashcoverage.Req{
			Input: &relevancefashiondashcoverage.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
				Params: &relevancefashiondashcoverage.Params{
					MinYearMonth: "2026-07",
					MaxYearMonth: "2026-11",
				},
			},
			Partitions: &relevancefashiondashcoverage.ReqPartitions{
				StoreId: "store_123",
			},
		},
		Resp: &relevancefashiondashcoverage.Resp{
			Output: &relevancefashiondashcoverage.RespOutput{
				Results: relevancefashiondashcoverage.Result{
					Rows: []*relevancefashiondashcoverage.Row{
						{
							RecomendationCoverage: 84.5,
							RecommendedItems:      1200,
							RecommendableItems:    1420,
							LongTailCoverage:      65.2,
							Top1Coverage:          98.0,
							Top1To5Coverage:       92.5,
							Top5To10Coverage:      87.1,
							Bottom90Coverage:      55.4,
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
		require.Equal(t, "relevance-fashion-dash-coverage", spec.Id)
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
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashcoverage.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.Output.Results.Rows, 1)
		require.Equal(t, 84.5, fnCopy.Resp.Output.Results.Rows[0].RecomendationCoverage)
	})
}
