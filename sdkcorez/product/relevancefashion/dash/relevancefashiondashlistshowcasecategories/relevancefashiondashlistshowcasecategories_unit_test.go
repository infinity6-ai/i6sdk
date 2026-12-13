package relevancefashiondashlistshowcasecategories_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionDashListShowcaseCategories(t *testing.T) {
	cat := "Accessories"
	fn := &relevancefashiondashlistshowcasecategories.Func{
		Req: &relevancefashiondashlistshowcasecategories.Req{
			Input: &relevancefashiondashlistshowcasecategories.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
			},
			Partitions: &relevancefashiondashlistshowcasecategories.ReqPartitions{
				StoreId: "store_123",
			},
		},
		Resp: &relevancefashiondashlistshowcasecategories.Resp{
			Output: &relevancefashiondashlistshowcasecategories.RespOutput{
				Results: relevancefashiondashlistshowcasecategories.Result{
					Rows: []*relevancefashiondashlistshowcasecategories.Row{
						{
							ShowcaseCategory: &cat,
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
		require.Equal(t, "relevance-fashion-dash-list-showcase-categories", spec.Id)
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
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashlistshowcasecategories.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.Output.Results.Rows, 1)
		require.Equal(t, "Accessories", *fnCopy.Resp.Output.Results.Rows[0].ShowcaseCategory)
	})
}
