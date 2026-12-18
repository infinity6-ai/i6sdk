package relevancefashioninferfbt_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionInferFbt(t *testing.T) {
	fn := &relevancefashioninferfbt.Func{
		Req: &relevancefashioninferfbt.Req{
			Input: &relevancefashioninferfbt.Input{
				Dataset: lakedsz.MustParse("test-dataset"),
			},
			Partitions: &relevancefashioninferfbt.Partitions{
				StoreId: "store_123",
				Version: "v1",
			},
			Params: &relevancefashioninferfbt.Params{
				SessionId: "sess_123",
				UserId:    "user_456",
				DisplayId: "disp_789",
				Skus: []*relevancefashioninferfbt.Sku{
					{SkuId: "sku_target"},
				},
				MaxResults: 10,
			},
		},
		Resp: &relevancefashioninferfbt.Resp{
			Output: &relevancefashioninferfbt.Output{
				PreSelect: &relevancefashioninferfbt.PreSelect{
					RecId: "rec_123",
					Results: []*relevancefashioninferfbt.Result{
						{
							Rating: 0.95,
							Skus: []*relevancefashioninferfbt.Sku{
								{SkuId: "sku_cand_1"},
							},
						},
						{
							Rating: 0.85,
							Skus: []*relevancefashioninferfbt.Sku{
								{SkuId: "sku_cand_2"},
							},
						},
					},
				},
				PostSelect: &relevancefashioninferfbt.PostSelect{
					SelectedSkuIds:    []string{"sku_cand_1"},
					UnavailableSkuIds: []string{"sku_cand_2"},
					Enrich: map[string]any{
						"headline": "Frequently Bought Together",
					},
				},
			},
		},
	}

	t.Run("Implements InferFunc interface", func(t *testing.T) {
		var inferFn inferfuncz.InferFunc = fn
		require.NotNil(t, inferFn)
	})

	t.Run("InferSpec matches expected values", func(t *testing.T) {
		spec := fn.InferSpec()
		require.Equal(t, "relevance-fashion-fbt", spec.ModelId)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, "relevance-fashion-infer-event-fbt", spec.EventTable.Get())
	})

	t.Run("InferDataRefs resolves all five schema nodes", func(t *testing.T) {
		refs := fn.InferDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Partitions)
		require.NotNil(t, refs.Params)
		require.NotNil(t, refs.PreSelect)
		require.NotNil(t, refs.PostSelect)
	})

	t.Run("JSON serialization roundtrip works with enrich passthrough", func(t *testing.T) {
		fnCopy := jsonz.MustCopy(fn, &relevancefashioninferfbt.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Equal(t, fn.Req.Params.SessionId, fnCopy.Req.Params.SessionId)
		require.Equal(t, fn.Req.Params.DisplayId, fnCopy.Req.Params.DisplayId)
		require.Len(t, fnCopy.Resp.Output.PreSelect.Results, 2)
		require.Equal(t, 0.95, fnCopy.Resp.Output.PreSelect.Results[0].Rating)
		require.Equal(t, "sku_cand_1", fnCopy.Resp.Output.PreSelect.Results[0].Skus[0].SkuId)
		require.Equal(t, []string{"sku_cand_1"}, fnCopy.Resp.Output.PostSelect.SelectedSkuIds)
		require.Equal(t, []string{"sku_cand_2"}, fnCopy.Resp.Output.PostSelect.UnavailableSkuIds)
		require.NotNil(t, fnCopy.Resp.Output.PostSelect.Enrich)
	})
}
