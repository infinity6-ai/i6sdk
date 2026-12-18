package infernav_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer/internal/infernav"
	"github.com/stretchr/testify/require"
)

type testSku struct {
	SkuId string `json:"sku_id"`
}

type testParams struct {
	SessionId  string     `json:"session_id,omitempty"`
	UserId     string     `json:"user_id,omitempty"`
	Skus       []*testSku `json:"skus"`
	MaxResults int        `json:"max_results,omitempty"`
}

type testReqInput struct {
	Dataset lakedsz.Dataset `json:"dataset"`
	Params  *testParams     `json:"params,omitempty"`
}

type testReqPartitions struct {
	StoreId string `json:"store_id"`
	Version string `json:"version,omitempty"`
}

type testFunc struct {
	inferfuncz.UnimplementedInferFunc
	input      *testReqInput
	partitions *testReqPartitions
	recId      string
	createdAt  string
}

func (f *testFunc) InferDataRefs() *inferfuncz.InferDataRefs {
	return &inferfuncz.InferDataRefs{
		Input: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"dataset": {
						Field: func() any { return &f.input.Dataset },
					},
				}
			},
		},
		Params: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"dataset": {
						Field: func() any { return &f.input.Dataset },
					},
					"session_id": {
						Field: func() any { return &f.input.Params.SessionId },
					},
					"user_id": {
						Field: func() any { return &f.input.Params.UserId },
					},
					"skus": {
						Array: schemaz.NewArray(schemaz.ArrayOptions[[]*testSku, *testSku]{
							Slice:      func() *[]*testSku { return &f.input.Params.Skus },
							NewElement: func(idx int) *testSku { return &testSku{} },
							Get: func(idx int, element **testSku) *schemaz.Schema {
								return &schemaz.Schema{
									Object: func(_ bool) map[string]*schemaz.Schema {
										return map[string]*schemaz.Schema{
											"sku_id": {
												Field: func() any { return &(*element).SkuId },
											},
										}
									},
								}
							},
						}),
					},
					"max_results": {
						Field: func() any { return &f.input.Params.MaxResults },
					},
				}
			},
		},
		Partitions: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"store_id": {
						Field: func() any { return &f.partitions.StoreId },
					},
					"version": {
						Field: func() any { return &f.partitions.Version },
					},
				}
			},
		},
		PreSelect: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"rec_id": {
						Field: func() any { return &f.recId },
					},
					"created_at": {
						Field: func() any { return &f.createdAt },
					},
				}
			},
		},
	}
}

func TestUnitInferNavExtractors(t *testing.T) {
	targetDs := lakedsz.MustParse("fashion-store-ds")

	fn := &testFunc{
		input: &testReqInput{
			Dataset: targetDs,
			Params: &testParams{
				SessionId: "sess_999",
				UserId:    "usr_888",
				Skus: []*testSku{
					{SkuId: "sku_target_1"},
					{SkuId: "sku_target_2"},
				},
				MaxResults: 15,
			},
		},
		partitions: &testReqPartitions{
			StoreId: "store_soho",
			Version: "v1",
		},
		recId: "rec_alpha",
	}

	refs := fn.InferDataRefs()

	t.Run("GetDataset returns dataset", func(t *testing.T) {
		require.Equal(t, targetDs, infernav.GetDataset(refs))
	})

	t.Run("SetDataset updates dataset", func(t *testing.T) {
		newDs := lakedsz.MustParse("updated-ds")
		infernav.SetDataset(refs, newDs)
		require.Equal(t, newDs, infernav.GetDataset(refs))
		infernav.SetDataset(refs, targetDs) // restore
	})

	t.Run("GetPartitions returns key values", func(t *testing.T) {
		parts := infernav.GetPartitions(refs)
		require.Equal(t, "store_soho", parts["store_id"])
		require.Equal(t, "v1", parts["version"])
	})

	t.Run("GetMaxResults resolves custom max_results", func(t *testing.T) {
		maxResults := infernav.GetMaxResults(refs, 20)
		require.Equal(t, 15, maxResults)
	})

	t.Run("GetParams returns params schema node", func(t *testing.T) {
		paramsSchema := infernav.GetParams(refs)
		require.NotNil(t, paramsSchema)
		require.NotNil(t, paramsSchema.Object)
	})

	t.Run("SetRecId assigns rec_id to schema", func(t *testing.T) {
		infernav.SetRecId(refs.PreSelect, "rec_updated")
		require.Equal(t, "rec_updated", fn.recId)
		infernav.SetRecId(refs.PreSelect, "rec_alpha") // restore
	})

	t.Run("SetCreatedAt assigns created_at to schema", func(t *testing.T) {
		infernav.SetCreatedAt(refs.PreSelect, "2026-10-08T12:00:00Z")
		require.Equal(t, "2026-10-08T12:00:00Z", fn.createdAt)
	})
}
