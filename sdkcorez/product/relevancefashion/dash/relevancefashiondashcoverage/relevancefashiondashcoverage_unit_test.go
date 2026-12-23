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
							RecomendationCoverage: ptr(84.5),
							RecommendedItems:      1200,
							RecommendableItems:    1420,
							LongTailCoverage:      ptr(65.2),
							Top1Coverage:          ptr(98.0),
							Top1To5Coverage:       ptr(92.5),
							Top5To10Coverage:      ptr(87.1),
							Bottom90Coverage:      ptr(55.4),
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
		require.Equal(t, ptr(84.5), fnCopy.Resp.Output.Results.Rows[0].RecomendationCoverage)
	})

	t.Run("JSON null coverage stays null", func(t *testing.T) {
		row := jsonz.MustCopy(map[string]any{"recommended_items": 0, "top_1_coverage": nil}, &relevancefashiondashcoverage.Row{})
		require.Nil(t, row.Top1Coverage)
		require.Nil(t, row.Top1To5Coverage)
		out := *jsonz.MustCopy(row, &map[string]any{})
		require.Contains(t, out, "top_1_coverage")
		require.Nil(t, out["top_1_coverage"])
	})
}

func ptr(v float64) *float64 { return &v }
