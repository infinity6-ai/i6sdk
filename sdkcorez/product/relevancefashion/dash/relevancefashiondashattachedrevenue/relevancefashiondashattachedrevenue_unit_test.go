package relevancefashiondashattachedrevenue_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashattachedrevenue"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionDashAttachedRevenue(t *testing.T) {
	fn := &relevancefashiondashattachedrevenue.Func{
		Req: &relevancefashiondashattachedrevenue.Req{
			Input: &relevancefashiondashattachedrevenue.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
				Params: &relevancefashiondashattachedrevenue.Params{
					MinYearMonth: "2026-07",
					MaxYearMonth: "2026-11",
				},
			},
			Partitions: &relevancefashiondashattachedrevenue.ReqPartitions{
				StoreId: "store_123",
			},
		},
		Resp: &relevancefashiondashattachedrevenue.Resp{
			Output: &relevancefashiondashattachedrevenue.RespOutput{
				Results: relevancefashiondashattachedrevenue.Result{
					Rows: []*relevancefashiondashattachedrevenue.Row{
						{
							AttachedRevenue:   15000.50,
							AttachedPurchases: 320,
							AttachedSkus:      85,
							AvgTicket:         46.87,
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
		require.Equal(t, "relevance-fashion-dash-attached-revenue", spec.Id)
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
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashattachedrevenue.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.Output.Results.Rows, 1)
		require.Equal(t, 15000.50, fnCopy.Resp.Output.Results.Rows[0].AttachedRevenue)
	})
}
