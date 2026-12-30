package infer_test

import (
	"context"
	"database/sql"
	"errors"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

type mockSku struct {
	SkuId string `json:"sku_id"`
}

type mockParams struct {
	SessionId  string     `json:"session_id,omitempty"`
	UserId     string     `json:"user_id,omitempty"`
	Skus       []*mockSku `json:"skus,omitempty"`
	MaxResults int        `json:"max_results,omitempty"`
}

type mockReqInput struct {
	Dataset lakedsz.Dataset `json:"dataset"`
	Params  *mockParams     `json:"params"`
}

type mockReqPartitions struct {
	StoreId string `json:"store_id"`
	Version string `json:"version"`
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

type mockResp struct {
	PreSelect  *mockPreSelect  `json:"pre_select,omitempty"`
	PostSelect *mockPostSelect `json:"post_select,omitempty"`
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
	var inputSchema *schemaz.Schema
	if m.input != nil {
		inputSchema = &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"dataset": {Field: func() any { return &m.input.Dataset }},
				}
			},
		}
	}

	var paramsSchema *schemaz.Schema
	if m.input != nil && m.input.Params != nil {
		paramsSchema = &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"dataset":     {Field: func() any { return &m.input.Dataset }},
					"session_id":  {Field: func() any { return &m.input.Params.SessionId }},
					"user_id":     {Field: func() any { return &m.input.Params.UserId }},
					"max_results": {Field: func() any { return &m.input.Params.MaxResults }},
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
		}
	}

	var partSchema *schemaz.Schema
	if m.partitions != nil {
		partSchema = &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"store_id": {Field: func() any { return &m.partitions.StoreId }},
					"version":  {Field: func() any { return &m.partitions.Version }},
				}
			},
		}
	}

	var preSelectSchema *schemaz.Schema
	if m.resp != nil {
		preSelectSchema = &schemaz.Schema{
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
		}
	}

	var postSelectSchema *schemaz.Schema
	if m.resp != nil {
		postSelectSchema = &schemaz.Schema{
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
		}
	}

	return &inferfuncz.InferDataRefs{
		Input:      inputSchema,
		Partitions: partSchema,
		Params:     paramsSchema,
		PreSelect:  preSelectSchema,
		PostSelect: postSelectSchema,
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
		('relevance-fashion-fbt-output', 'SELECT json_object("candidates", json_array(json_object("sku_id", "cand_1", "score", 0.95), json_object("sku_id", "cand_2", "score", 0.85))) AS ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL')
	`)
	require.NoError(t, err)
	return db
}

func TestUnitInferClientExecute(t *testing.T) {
	ctx := t.Context()

	emittedTable := false
	var capturedTelemetry map[string]any
	mockSink := infer.EventSinkFunc{
		OnTableEvent: func(_ context.Context, table laketbnamez.TableName, evt any) error {
			emittedTable = true
			require.Equal(t, "relevance-fashion-infer-event-fbt", table.String())
			require.NotNil(t, evt)
			if m, ok := evt.(map[string]any); ok {
				capturedTelemetry = m
			}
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
			return setupTestDB(t), nil
		}),
		Predictor: mockPredictor,
		EventSink: mockSink,
	})

	fn := &mockInferFunc{
		input: &mockReqInput{
			Dataset: lakedsz.MustParse("fashion-store"),
			Params: &mockParams{
				SessionId:  "sess_123",
				UserId:     "usr_456",
				Skus:       []*mockSku{{SkuId: "target_sku_100"}},
				MaxResults: 10,
			},
		},
		partitions: &mockReqPartitions{
			StoreId: "store_soho",
			Version: "v1",
		},
		resp: &mockResp{},
		spec: inferfuncz.InferSpec{
			ModelId:    "relevance-fashion-fbt",
			Version:    "v1",
			EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
		},
	}

	t.Run("Executes pipeline with default callback", func(t *testing.T) {
		status, err := client.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)

		// 1. Verify PreSelect
		require.NotNil(t, fn.resp.PreSelect)
		require.NotEmpty(t, fn.resp.PreSelect.RecId)
		require.Len(t, fn.resp.PreSelect.Candidates, 2)
		require.Equal(t, "cand_1", fn.resp.PreSelect.Candidates[0].SkuId)
		require.Equal(t, 0.95, fn.resp.PreSelect.Candidates[0].Score)

		// 2. Verify Telemetry emission
		require.True(t, emittedTable)
		require.NotEmpty(t, capturedTelemetry["created_at"])
		require.NotEmpty(t, capturedTelemetry["finished_at"])
		require.Nil(t, capturedTelemetry["error"])

		preSel, ok := capturedTelemetry["pre_select"].(map[string]any)
		require.True(t, ok)
		require.NotEmpty(t, preSel["created_at"])

		postSel, ok := capturedTelemetry["post_select"].(map[string]any)
		require.True(t, ok)
		require.NotEmpty(t, postSel["created_at"])
	})

	t.Run("Emits error telemetry with finished_at and error details on callback failure", func(t *testing.T) {
		failingCallback := func(_ context.Context, _, _, _ any) error {
			return errors.New("business rules assertion failed")
		}

		capturedTelemetry = nil
		status, err := client.Execute(ctx, fn, infer.WithCallback(failingCallback))
		require.Error(t, err)
		require.Equal(t, 500, status)

		require.NotNil(t, capturedTelemetry)
		require.NotEmpty(t, capturedTelemetry["created_at"])
		require.NotEmpty(t, capturedTelemetry["finished_at"])
		errMap, ok := capturedTelemetry["error"].(map[string]any)
		require.True(t, ok)
		require.Contains(t, errMap["message"], "business rules assertion failed")

		preSel, ok := capturedTelemetry["pre_select"].(map[string]any)
		require.True(t, ok)
		require.NotEmpty(t, preSel["created_at"])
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
					Skus:       []*mockSku{{SkuId: "target_sku_100"}},
					MaxResults: 5,
				},
			},
			partitions: &mockReqPartitions{
				StoreId: "store_soho",
			},
			resp: &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "relevance-fashion-fbt",
				Version:    "v1",
				EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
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
	})

	t.Run("Inference succeeds when telemetry emission fails", func(t *testing.T) {
		failingClient := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return setupTestDB(t), nil
			}),
			Predictor: mockPredictor,
			EventSink: infer.EventSinkFunc{
				OnTableEvent: func(_ context.Context, _ laketbnamez.TableName, _ any) error {
					return errors.New("telemetry network drop")
				},
			},
		})

		fnFailingSink := &mockInferFunc{
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("fashion-store"),
				Params: &mockParams{
					Skus: []*mockSku{{SkuId: "target_sku_100"}},
				},
			},
			partitions: &mockReqPartitions{
				StoreId: "store_soho",
				Version: "v1",
			},
			resp: &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "relevance-fashion-fbt",
				Version:    "v1",
				EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
			},
		}

		status, err := failingClient.Execute(ctx, fnFailingSink)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fnFailingSink.resp.PreSelect)
	})

	t.Run("Run succeeds when telemetry emission fails", func(t *testing.T) {
		failingClient := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return setupTestDB(t), nil
			}),
			Predictor: mockPredictor,
			EventSink: infer.EventSinkFunc{
				OnTableEvent: func(_ context.Context, _ laketbnamez.TableName, _ any) error {
					return errors.New("telemetry network drop")
				},
			},
		})

		res, err := failingClient.Run(ctx, infer.QueryOptions{
			Dataset:    "fashion-store",
			ModelName:  "relevance-fashion-fbt",
			Partitions: map[string]string{"store_id": "store_soho", "version": "v1"},
			Params: map[string]any{
				"skus": []map[string]any{{"sku_id": "target_sku_100"}},
			},
			EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
		})
		require.NoError(t, err)
		require.NotNil(t, res)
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

	t.Run("Returns 400 when dataset is missing with optional event_table", func(t *testing.T) {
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
			spec: inferfuncz.InferSpec{
				ModelId: "test-model",
			},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 400, status)
		require.ErrorContains(t, err, "dataset is required")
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
			spec: inferfuncz.InferSpec{
				ModelId:    "test-model",
				EventTable: laketbnamez.MustParse("test-event-table"),
			},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 400, status)
		require.ErrorContains(t, err, "dataset is required")
	})

	t.Run("Resolves dataset strictly from refs", func(t *testing.T) {
		var capturedDataset string
		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, ds, _ string, _ map[string]string) (*sql.DB, error) {
				capturedDataset = ds
				return nil, errors.New("db stop")
			}),
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return "", nil
			}),
		})
		fn := &mockInferFunc{
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("refs-dataset-xyz"),
			},
			resp: &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "test-model",
				Version:    "v1",
				EventTable: laketbnamez.MustParse("test-event-table"),
			},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 500, status)
		require.ErrorContains(t, err, "db stop")
		require.Equal(t, "refs-dataset-xyz", capturedDataset)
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
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("test-ds"),
				Params:  &mockParams{},
			},
			partitions: &mockReqPartitions{Version: "v1"},
			resp:       &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "test-model",
				Version:    "v1",
				EventTable: laketbnamez.MustParse("test-event-table"),
			},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 500, status)
		require.ErrorContains(t, err, "failed to resolve SQLite db")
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
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("test-ds"),
				Params:  &mockParams{},
			},
			partitions: &mockReqPartitions{},
			resp:       &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "test-model",
				EventTable: laketbnamez.MustParse("test-event-table"),
			},
		}
		status, err := c.Execute(ctx, fn)
		require.Equal(t, 400, status)
		require.ErrorContains(t, err, "model version is required")
	})

	t.Run("Hydrates statecache tables and reconciles cache updates", func(t *testing.T) {
		dbPath := filepath.Join(t.TempDir(), "model-cache.db")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)

		// Create namedqueries table with cache-read and cache-write queries
		_, err = db.Exec(`
			CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);
			INSERT INTO namedqueries VALUES
			('relevance-fashion-fbt-cache-read', 'SELECT ''[{"name":"unavailable-skus"}]'' AS ret;'),
			('relevance-fashion-fbt-input', 'SELECT ''{"tensor": [1.0, 2.0]}'' AS ret;'),
			('relevance-fashion-fbt-output', '
				SELECT json_object(
					''candidates'', json_array(
						json_object(''sku_id'', ''cand_1'', ''score'', 0.9)
					)
				) AS ret
				WHERE NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = ''cand_1'');
			'),
			('relevance-fashion-fbt-cache-write', '
				SELECT json_object(
					''updates'', json_array(
						json_object(
							''name'', ''unavailable-skus'',
							''puts'', json_array(json_object(''id'', ''cand_out'', ''data'', json_object(''reason'', ''oos''))),
							''deletes'', json_array(''cand_back'')
						)
					)
				) AS ret;
			');
		`)
		require.NoError(t, err)
		require.NoError(t, db.Close())

		// Setup mock cache DB with 1 unavailable sku ('cand_blocked')
		cacheDbPath := filepath.Join(t.TempDir(), "cache.db")
		cacheDB, err := sql.Open("sqlite", cacheDbPath)
		require.NoError(t, err)
		_, err = cacheDB.Exec(`
			CREATE TABLE statecache (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT);
			INSERT INTO statecache VALUES ('cand_blocked', NULL, 123456789, '{"reason":"oos"}');
		`)
		require.NoError(t, err)
		require.NoError(t, cacheDB.Close())

		var capturedPuts []any
		var capturedDeletes []string
		var capturedCacheName string

		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return sql.Open("sqlite", dbPath)
			}),
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return `{"outputs": "[0.9]"}`, nil
			}),
			Statecache: infer.StatecacheDBProviderFunc(func(_ context.Context, dataset, name, storeId string) (*sql.DB, error) {
				require.Equal(t, "test-ds", dataset)
				require.Equal(t, "unavailable-skus", name)
				return sql.Open("sqlite", cacheDbPath)
			}),
			StatecacheUpdater: infer.StatecacheUpdaterFunc(func(_ context.Context, dataset, name, storeId string, puts []any, deletes []string) error {
				capturedCacheName = name
				capturedPuts = puts
				capturedDeletes = deletes
				return nil
			}),
		})

		fn := &mockInferFunc{
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("test-ds"),
				Params:  &mockParams{UserId: "test"},
			},
			partitions: &mockReqPartitions{StoreId: "store-123", Version: "v1"},
			resp:       &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "relevance-fashion-fbt",
				Version:    "v1",
				EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
			},
		}

		status, err := c.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)

		// Verify candidate was returned
		require.NotNil(t, fn.resp.PreSelect)
		require.Len(t, fn.resp.PreSelect.Candidates, 1)
		require.Equal(t, "cand_1", fn.resp.PreSelect.Candidates[0].SkuId)

		// Verify cache-write triggered updater
		require.Equal(t, "unavailable-skus", capturedCacheName)
		require.Len(t, capturedPuts, 1)
		require.Equal(t, []string{"cand_back"}, capturedDeletes)
	})

	t.Run("Hydrates statecache gracefully when statecache DB open fails", func(t *testing.T) {
		dbPath := filepath.Join(t.TempDir(), "model_fail.db")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)

		_, err = db.Exec(`
			CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);
			INSERT INTO namedqueries (name, query) VALUES
			('fail-model-input', 'SELECT json_object(''inputs'', ?1) AS ret;'),
			('fail-model-cache-read', 'SELECT ''[{"name":"unavailable-skus"}]'' AS ret;'),
			('fail-model-output', '
				SELECT json_object(
					''candidates'', json_array(json_object(''sku_id'', ''cand_1''))
				) AS ret
				WHERE NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = ''cand_1'');
			');
		`)
		require.NoError(t, err)
		require.NoError(t, db.Close())

		c := infer.NewClient(infer.Options{
			DBProvider: infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
				return sql.Open("sqlite", dbPath)
			}),
			Predictor: infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
				return `{"outputs": "[0.9]"}`, nil
			}),
			Statecache: infer.StatecacheDBProviderFunc(func(_ context.Context, dataset, name, storeId string) (*sql.DB, error) {
				return nil, errors.New("HTTP 401 Unauthorized: token missing")
			}),
		})

		fn := &mockInferFunc{
			input: &mockReqInput{
				Dataset: lakedsz.MustParse("test-ds"),
				Params:  &mockParams{UserId: "test"},
			},
			partitions: &mockReqPartitions{StoreId: "store-123", Version: "v1"},
			resp:       &mockResp{},
			spec: inferfuncz.InferSpec{
				ModelId:    "fail-model",
				Version:    "v1",
				EventTable: laketbnamez.MustParse("relevance-fashion-infer-event-fbt"),
			},
		}

		status, err := c.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)

		require.NotNil(t, fn.resp.PreSelect)
		require.Len(t, fn.resp.PreSelect.Candidates, 1)
		require.Equal(t, "cand_1", fn.resp.PreSelect.Candidates[0].SkuId)
	})
}
