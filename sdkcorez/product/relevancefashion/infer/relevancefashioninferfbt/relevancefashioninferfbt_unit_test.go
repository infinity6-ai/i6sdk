package relevancefashioninferfbt_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferspeczv2"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitRelevanceFashionInferFbt(t *testing.T) {
	fn := &relevancefashioninferfbt.Func{
		Req: &relevancefashioninferfbt.Req{
			Input: &relevancefashioninferfbt.ReqInput{
				Dataset: lakedsz.MustParse("test-dataset"),
				Params: &relevancefashioninferfbt.Params{
					SessionId: "sess_123",
					UserId:    "user_456",
					Skus: []*relevancefashioninferfbt.Sku{
						{SkuId: "sku_target"},
					},
					Limit: 10,
				},
			},
			Partitions: &relevancefashioninferfbt.ReqPartitions{
				StoreId: "store_123",
				Version: "v1",
			},
		},
		Resp: &relevancefashioninferfbt.Resp{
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
				RecId: "rec_123",
				Results: []*relevancefashioninferfbt.Result{
					{
						Rating: 0.95,
						Skus: []*relevancefashioninferfbt.Sku{
							{SkuId: "sku_cand_1"},
						},
					},
				},
				SelectedSkuIds:    []string{"sku_cand_1"},
				UnavailableSkuIds: []string{"sku_cand_2"},
				Enrich: map[string]any{
					"headline": "Frequently Bought Together",
				},
			},
			Output: &relevancefashioninferfbt.RespOutput{
				RecId: "rec_123",
				PostSelect: &relevancefashioninferfbt.PostSelect{
					RecId: "rec_123",
					Results: []*relevancefashioninferfbt.Result{
						{
							Rating: 0.95,
							Skus: []*relevancefashioninferfbt.Sku{
								{SkuId: "sku_cand_1"},
							},
						},
					},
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

	t.Run("Implements InferFunc V2 interface", func(t *testing.T) {
		var inferFnV2 inferspeczv2.InferFunc = fn
		require.NotNil(t, inferFnV2)
		specV2 := inferFnV2.InferSpecV2()
		require.Equal(t, "relevance-fashion-fbt", specV2.ModelId)
		require.Equal(t, "v1", specV2.Version)
		require.Equal(t, "relevance-fashion-infer-event-fbt", specV2.EventTable.Get())
		refsV2 := inferFnV2.InferDataRefsV2()
		require.NotNil(t, refsV2)
		require.NotNil(t, refsV2.Partitions)
		require.NotNil(t, refsV2.Params)
		require.NotNil(t, refsV2.PreSelect)
		require.NotNil(t, refsV2.PostSelect)
	})

	t.Run("InferSpec matches expected values", func(t *testing.T) {
		spec := fn.InferSpec()
		require.Equal(t, "relevance-fashion-fbt", spec.ModelId)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, "ingest-stream-relevance-fashion-event", spec.EventApi)
	})

	t.Run("InferDataRefs resolves all five schema nodes", func(t *testing.T) {
		refs := fn.InferDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Partitions)
		require.NotNil(t, refs.PreSelect)
		require.NotNil(t, refs.PostSelect)
		require.NotNil(t, refs.Output)
	})

	t.Run("JSON serialization roundtrip works with enrich passthrough", func(t *testing.T) {
		fnCopy := jsonz.MustCopy(fn, &relevancefashioninferfbt.Func{})
		require.Equal(t, fn.Req.Input.Dataset, fnCopy.Req.Input.Dataset)
		require.Equal(t, fn.Req.Input.Params.SessionId, fnCopy.Req.Input.Params.SessionId)
		require.Equal(t, fn.Req.Partitions.StoreId, fnCopy.Req.Partitions.StoreId)
		require.Len(t, fnCopy.Resp.PreSelect.Results, 2)
		require.Equal(t, 0.95, fnCopy.Resp.PreSelect.Results[0].Rating)
		require.Equal(t, "sku_cand_1", fnCopy.Resp.PreSelect.Results[0].Skus[0].SkuId)
		require.Equal(t, []string{"sku_cand_1"}, fnCopy.Resp.PostSelect.SelectedSkuIds)
		require.Equal(t, []string{"sku_cand_2"}, fnCopy.Resp.PostSelect.UnavailableSkuIds)
		require.Equal(t, "rec_123", fnCopy.Resp.Output.RecId)
		require.NotNil(t, fnCopy.Resp.PostSelect.Enrich)
	})
}
