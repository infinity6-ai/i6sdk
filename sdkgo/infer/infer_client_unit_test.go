package infer_test

import (
	"context"
	"database/sql"
	"errors"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

type mockSku struct {
	SkuId string `json:"sku_id"`
}

type mockParams struct {
	SessionId string     `json:"session_id,omitempty"`
	UserId    string     `json:"user_id,omitempty"`
	Skus      []*mockSku `json:"skus"`
	Limit     int        `json:"limit,omitempty"`
}

type mockReqInput struct {
	Dataset lakedsz.Dataset `json:"dataset"`
	Params  *mockParams     `json:"params,omitempty"`
}

type mockReqPartitions struct {
	StoreId string `json:"store_id"`
	Version string `json:"version,omitempty"`
}

type mockCandidate struct {
	SkuId string  `json:"sku_id"`
	Score float64 `json:"score"`
}

type mockPreSelect struct {
	RecId      string           `json:"rec_id"`
	Candidates []*mockCandidate `json:"candidates"`
}

type mockPostSelectSku struct {
	SkuId  string  `json:"sku_id"`
	Score  float64 `json:"score"`
	Enrich any     `json:"enrich,omitempty"`
}

type mockPostSelect struct {
	RecId             string               `json:"rec_id"`
	SelectedSkus      []*mockPostSelectSku `json:"selected_skus,omitempty"`
	UnavailableSkuIds []string             `json:"unavailable_sku_ids,omitempty"`
	Enrich            any                  `json:"enrich,omitempty"`
}

type mockRespOutput struct {
	RecId      string          `json:"rec_id"`
	PostSelect *mockPostSelect `json:"post_select,omitempty"`
}

type mockResp struct {
	PreSelect  *mockPreSelect  `json:"pre_select,omitempty"`
	PostSelect *mockPostSelect `json:"post_select,omitempty"`
	Output     *mockRespOutput `json:"output,omitempty"`
}

type mockInferFunc struct {
	inferfuncz.UnimplementedInferFunc
	input      *mockReqInput
	partitions *mockReqPartitions
	resp       *mockResp
	spec       inferfuncz.InferSpec
}

func (m *mockInferFunc) InferSpec() inferfuncz.InferSpec {
	return m.spec
}

func (m *mockInferFunc) InferDataRefs() *inferfuncz.InferDataRefs {
	return &inferfuncz.InferDataRefs{
		Input: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"dataset": {Field: func() any { return &m.input.Dataset }},
					"params": {
						Object: func(read bool) map[string]*schemaz.Schema {
							return map[string]*schemaz.Schema{
								"session_id": {Field: func() any { return &m.input.Params.SessionId }},
								"user_id":    {Field: func() any { return &m.input.Params.UserId }},
								"limit":      {Field: func() any { return &m.input.Params.Limit }},
								"skus": {
									Array: schemaz.NewArray(schemaz.ArrayOptions[[]*mockSku, *mockSku]{
										Slice:      func() *[]*mockSku { return &m.input.Params.Skus },
										NewElement: func(idx int) *mockSku { return &mockSku{} },
										Get: func(idx int, el **mockSku) *schemaz.Schema {
											return &schemaz.Schema{
												Object: func(_ bool) map[string]*schemaz.Schema {
													return map[string]*schemaz.Schema{
														"sku_id": {Field: func() any { return &(*el).SkuId }},
													}
												},
											}
										},
									}),
								},
							}
						},
					},
				}
			},
		},
		Partitions: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"store_id": {Field: func() any { return &m.partitions.StoreId }},
					"version":  {Field: func() any { return &m.partitions.Version }},
				}
			},
		},
		PreSelect: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if m.resp.PreSelect == nil {
					m.resp.PreSelect = &mockPreSelect{}
				}
				return map[string]*schemaz.Schema{
					"rec_id": {Field: func() any { return &m.resp.PreSelect.RecId }},
					"candidates": {
						Array: schemaz.NewArray(schemaz.ArrayOptions[[]*mockCandidate, *mockCandidate]{
							Slice:      func() *[]*mockCandidate { return &m.resp.PreSelect.Candidates },
							NewElement: func(idx int) *mockCandidate { return &mockCandidate{} },
							Get: func(idx int, el **mockCandidate) *schemaz.Schema {
								return &schemaz.Schema{
									Object: func(_ bool) map[string]*schemaz.Schema {
										return map[string]*schemaz.Schema{
											"sku_id": {Field: func() any { return &(*el).SkuId }},
											"score":  {Field: func() any { return &(*el).Score }},
										}
									},
								}
							},
						}),
					},
				}
			},
		},
		PostSelect: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if m.resp.PostSelect == nil {
					m.resp.PostSelect = &mockPostSelect{}
				}
				return map[string]*schemaz.Schema{
					"rec_id": {Field: func() any { return &m.resp.PostSelect.RecId }},
					"selected_skus": {
						Array: schemaz.NewArray(schemaz.ArrayOptions[[]*mockPostSelectSku, *mockPostSelectSku]{
							Slice:      func() *[]*mockPostSelectSku { return &m.resp.PostSelect.SelectedSkus },
							NewElement: func(idx int) *mockPostSelectSku { return &mockPostSelectSku{} },
							Get: func(idx int, el **mockPostSelectSku) *schemaz.Schema {
								return &schemaz.Schema{
									Object: func(_ bool) map[string]*schemaz.Schema {
										return map[string]*schemaz.Schema{
											"sku_id": {Field: func() any { return &(*el).SkuId }},
											"score":  {Field: func() any { return &(*el).Score }},
											"enrich": {Field: func() any { return &(*el).Enrich }},
										}
									},
								}
							},
						}),
					},
					"unavailable_sku_ids": {Field: func() any { return &m.resp.PostSelect.UnavailableSkuIds }},
					"enrich":              {Field: func() any { return &m.resp.PostSelect.Enrich }},
				}
			},
		},
		Output: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if m.resp.Output == nil {
					m.resp.Output = &mockRespOutput{}
				}
				return map[string]*schemaz.Schema{
					"rec_id": {Field: func() any { return &m.resp.Output.RecId }},
					"post_select": {
						Object: func(_ bool) map[string]*schemaz.Schema {
							if m.resp.Output.PostSelect == nil {
								m.resp.Output.PostSelect = &mockPostSelect{}
							}
							return map[string]*schemaz.Schema{
								"rec_id": {Field: func() any { return &m.resp.Output.PostSelect.RecId }},
								"selected_skus": {
									Array: schemaz.NewArray(schemaz.ArrayOptions[[]*mockPostSelectSku, *mockPostSelectSku]{
										Slice:      func() *[]*mockPostSelectSku { return &m.resp.Output.PostSelect.SelectedSkus },
										NewElement: func(idx int) *mockPostSelectSku { return &mockPostSelectSku{} },
										Get: func(idx int, el **mockPostSelectSku) *schemaz.Schema {
											return &schemaz.Schema{
												Object: func(_ bool) map[string]*schemaz.Schema {
													return map[string]*schemaz.Schema{
														"sku_id": {Field: func() any { return &(*el).SkuId }},
														"score":  {Field: func() any { return &(*el).Score }},
														"enrich": {Field: func() any { return &(*el).Enrich }},
													}
												},
											}
										},
									}),
								},
								"unavailable_sku_ids": {Field: func() any { return &m.resp.Output.PostSelect.UnavailableSkuIds }},
								"enrich":              {Field: func() any { return &m.resp.Output.PostSelect.Enrich }},
							}
						},
					},
				}
			},
		},
	}
}

func setupTestDB(t *testing.T) *sql.DB {
	t.Helper()
	db, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)

	_, err = db.Exec(`CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)`)
	require.NoError(t, err)

	_, err = db.Exec(`INSERT INTO namedqueries (name, query) VALUES 
		('relevance-fashion-fbt-input', 'SELECT json_object("inputs", json(?1)) AS ret'),
		('relevance-fashion-fbt-output', 'SELECT json_object("candidates", json_array(json_object("sku_id", "cand_1", "score", 0.95), json_object("sku_id", "cand_2", "score", 0.85))) AS ret WHERE ?1 IS NOT NULL AND ?2 > 0')
	`)
	require.NoError(t, err)
	return db
}

func TestUnitInferClientExecute(t *testing.T) {
	ctx := t.Context()
	db := setupTestDB(t)
	defer db.Close()

	var emittedPre, emittedPost bool

	mockSink := infer.EventSinkFunc{
		OnPreSelect: func(_ context.Context, api string, evt infer.TelemetryEvent) error {
			emittedPre = true
			require.Equal(t, "ingest_stream_event", api)
			require.NotEmpty(t, evt.Id)
			require.NotNil(t, evt.InferPreSelect)
			require.Equal(t, "relevance-fashion-fbt", evt.InferPreSelect.Model.Id)
			return nil
		},
		OnPostSelect: func(_ context.Context, api string, evt infer.TelemetryEvent) error {
			emittedPost = true
			require.Equal(t, "ingest_stream_event", api)
			require.NotEmpty(t, evt.Id)
			require.NotNil(t, evt.InferPostSelect)
			require.Equal(t, "relevance-fashion-fbt", evt.InferPostSelect.Model.Id)
			return nil
		},
	}

	mockPredictor := infer.PredictorFunc(func(_ context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (string, error) {
		require.Equal(t, "fashion-store", dataset)
		require.Equal(t, "relevance-fashion-fbt", modelId)
		require.Equal(t, "v1", version)
		require.Contains(t, inputs, "target_sku_100")
		return `{"predictions":[0.95, 0.85]}`, nil
	})

	client := infer.NewClient(infer.Options{
		DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
			return db, nil
		}),
		Predictor: mockPredictor,
		EventSink: mockSink,
	})

	fn := &mockInferFunc{
		input: &mockReqInput{
			Dataset: lakedsz.MustParse("fashion-store"),
			Params: &mockParams{
				SessionId: "sess_123",
				UserId:    "usr_456",
				Skus:      []*mockSku{{SkuId: "target_sku_100"}},
				Limit:     10,
			},
		},
		partitions: &mockReqPartitions{
			StoreId: "store_soho",
			Version: "v1",
		},
		resp: &mockResp{},
		spec: inferfuncz.InferSpec{
			ModelId:  "relevance-fashion-fbt",
			Version:  "v1",
			EventApi: "ingest_stream_event",
		},
	}

	t.Run("Executes 5-stage pipeline with default callback", func(t *testing.T) {
		status, err := client.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)

		// 1. Verify PreSelect
		require.NotNil(t, fn.resp.PreSelect)
		require.NotEmpty(t, fn.resp.PreSelect.RecId)
		require.Len(t, fn.resp.PreSelect.Candidates, 2)
		require.Equal(t, "cand_1", fn.resp.PreSelect.Candidates[0].SkuId)
		require.Equal(t, 0.95, fn.resp.PreSelect.Candidates[0].Score)

		// 2. Verify Output envelope
		require.NotNil(t, fn.resp.Output)
		require.Equal(t, fn.resp.PreSelect.RecId, fn.resp.Output.RecId)

		// 3. Verify Telemetry emission
		require.True(t, emittedPre)
		require.True(t, emittedPost)
	})

	t.Run("Executes pipeline with custom business callback and enrich passthrough", func(t *testing.T) {
		customCallback := func(_ context.Context, params any, preSelect any, postSelect any) error {
			pMap, ok := postSelect.(*any)
			require.True(t, ok)

			// Filter out cand_2 as out of stock, enrich cand_1
			*pMap = map[string]any{
				"selected_skus": []map[string]any{
					{
						"sku_id": "cand_1",
						"score":  0.95,
						"enrich": map[string]any{
							"title": "Jeans Dark Wash",
							"price": 39.99,
						},
					},
				},
				"unavailable_sku_ids": []string{"cand_2"},
				"enrich": map[string]any{
					"headline": "Frequently Bought Together",
				},
			}
			return nil
		}

		fn2 := &mockInferFunc{
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("fashion-store"),
				Params: &mockParams{
					Skus:  []*mockSku{{SkuId: "target_sku_100"}},
					Limit: 5,
				},
			},
			partitions: &mockReqPartitions{
				StoreId: "store_soho",
			},
			resp: &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId: "relevance-fashion-fbt",
				Version: "v1",
			},
		}

		status, err := client.Execute(ctx, fn2, infer.WithCallback(customCallback))
		require.NoError(t, err)
		require.Equal(t, 200, status)

		// Verify PostSelect has custom enrich and unavailable IDs
		require.NotNil(t, fn2.resp.PostSelect)
		require.Len(t, fn2.resp.PostSelect.SelectedSkus, 1)
		require.Equal(t, "cand_1", fn2.resp.PostSelect.SelectedSkus[0].SkuId)
		require.Equal(t, []string{"cand_2"}, fn2.resp.PostSelect.UnavailableSkuIds)
		require.NotNil(t, fn2.resp.PostSelect.SelectedSkus[0].Enrich)
		require.NotNil(t, fn2.resp.PostSelect.Enrich)

		// Verify Output matches PostSelect
		require.NotNil(t, fn2.resp.Output)
		require.NotNil(t, fn2.resp.Output.PostSelect)
		require.Equal(t, "cand_1", fn2.resp.Output.PostSelect.SelectedSkus[0].SkuId)
	})
}

func TestUnitInferClientErrorCases(t *testing.T) {
	ctx := t.Context()

	t.Run("Panics on nil function", func(t *testing.T) {
		c := infer.NewClient(infer.Options{})
		require.Panics(t, func() {
			_, _ = c.Execute(ctx, nil)
		})
	})

	t.Run("Returns 500 when DBProvider is nil", func(t *testing.T) {
		c := infer.NewClient(infer.Options{
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return "", nil
			}),
		})
		status, err := c.Execute(ctx, &mockInferFunc{})
		require.Equal(t, 500, status)
		require.ErrorContains(t, err, "DBProvider is not configured")
	})

	t.Run("Returns 500 when ModelPredictor is nil", func(t *testing.T) {
		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return nil, nil
			}),
		})
		status, err := c.Execute(ctx, &mockInferFunc{})
		require.Equal(t, 500, status)
		require.ErrorContains(t, err, "ModelPredictor is not configured")
	})

	t.Run("Returns 400 when dataset is missing", func(t *testing.T) {
		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return nil, nil
			}),
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return "", nil
			}),
		})
		fn := &mockInferFunc{
			input: &mockReqInput{},
			resp:  &mockResp{},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 400, status)
		require.ErrorContains(t, err, "dataset is required")
	})

	t.Run("Returns 500 when DBProvider fails", func(t *testing.T) {
		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return nil, errors.New("disk failure")
			}),
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return "", nil
			}),
		})
		fn := &mockInferFunc{
			input:      &mockReqInput{Dataset: lakedsz.MustParse("test-ds")},
			partitions: &mockReqPartitions{Version: "v1"},
			resp:       &mockResp{},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 500, status)
		require.ErrorContains(t, err, "failed to resolve model database")
	})

	t.Run("Returns 400 when version is missing from partitions and spec", func(t *testing.T) {
		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return nil, nil
			}),
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return "", nil
			}),
		})
		fn := &mockInferFunc{
			input:      &mockReqInput{Dataset: lakedsz.MustParse("test-ds")},
			partitions: &mockReqPartitions{},
			resp:       &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId: "test-model",
			},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 400, status)
		require.ErrorContains(t, err, "infer: version is required in partitions or model spec")
	})
}
