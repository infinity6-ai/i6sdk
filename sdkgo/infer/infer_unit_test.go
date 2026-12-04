package infer_test

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapistreamevent"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestModelSqliteDb(t *testing.T, dir string) string {
	t.Helper()
	dbPath := filepath.Join(dir, "model.bin")
	db, err := sql.Open("sqlite", dbPath)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)

	_, err = db.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		(
			'model-relevance-fashion-fbt-input',
			'SELECT json_object("tensors", ?1) AS ret'
		),
		(
			'model-relevance-fashion-fbt-output',
			'SELECT json_object(
				"results", json_array(
					json_object("rating", 0.95, "skus", json_array(json_object("sku_id", "sku-rec-1"))),
					json_object("rating", 0.90, "skus", json_array(json_object("sku_id", "sku-in-cart"))),
					json_object("rating", 0.85, "skus", json_array(json_object("sku_id", "sku-rec-2")))
				)
			) AS ret WHERE ?1 IS NOT NULL AND ?2 > 0'
		)
	`)
	require.NoError(t, err)
	return dbPath
}

func TestUnitDefaultSelectResults(t *testing.T) {
	t.Run("Returns results as-is without modification", func(t *testing.T) {
		results := map[string]any{
			"scores": []any{0.99, 0.88},
		}
		selected := infer.DefaultSelectResults(nil, results)
		require.Equal(t, results, selected)
	})

	t.Run("Custom SelectResults callback transforms output", func(t *testing.T) {
		results := map[string]any{
			"items": []any{"item-a", "item-b", "item-c"},
		}
		customFilter := func(req any, res any) any {
			return map[string]any{"filtered": []any{"item-a"}}
		}
		selected := customFilter(nil, results)
		require.Equal(t, map[string]any{"filtered": []any{"item-a"}}, selected)
	})
}

func TestUnitInferResolveSqliteUrl(t *testing.T) {
	ctx := context.Background()

	t.Run("Resolves sqlite.bin URL from model metadata", func(t *testing.T) {
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if mApi, ok := api.(*dszapimodelget.Api); ok {
					require.Equal(t, lakedsz.MustParse("my-ds"), mApi.Req.Params.Dataset)
					require.Equal(t, "relevance-fashion-fbt", mApi.Req.Params.ModelName)
					mApi.Resp = &dszapimodelget.Resp{
						Payload: &dszapimodelget.RespPayload{
							Urls: []*dszapimodelget.ModelFile{
								{Name: "config.json", Url: "https://example.com/config.json"},
								{Name: "sqlite.bin", Url: "https://example.com/sqlite.bin"},
							},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		client := infer.New(infer.Options{Apis: apis})
		url, err := client.ResolveSqliteUrl(ctx, infer.QueryOptions{
			Dataset:   "my-ds",
			ModelName: "relevance-fashion-fbt",
		})
		require.NoError(t, err)
		require.Equal(t, "https://example.com/sqlite.bin", url)
	})

	t.Run("Returns error when sqlite.bin file is missing", func(t *testing.T) {
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if mApi, ok := api.(*dszapimodelget.Api); ok {
					mApi.Resp = &dszapimodelget.Resp{
						Payload: &dszapimodelget.RespPayload{
							Urls: []*dszapimodelget.ModelFile{
								{Name: "config.json", Url: "https://example.com/config.json"},
							},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		client := infer.New(infer.Options{Apis: apis})
		_, err := client.ResolveSqliteUrl(ctx, infer.QueryOptions{
			Dataset:   "my-ds",
			ModelName: "relevance-fashion-fbt",
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "has no sqlite.bin file available")
	})
}

func TestUnitInfer3StepPipeline(t *testing.T) {
	ctx := context.Background()
	tmpDir, err := os.MkdirTemp("", "i6-infer-test-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	dbPath := createTestModelSqliteDb(t, tmpDir)
	dbBytes, err := os.ReadFile(dbPath)
	require.NoError(t, err)

	tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", `"etag-infer-db"`)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(dbBytes)
	}))
	defer tsStorage.Close()

	var predictCalls int32
	var recrawCalls int32
	var recshowCalls int32

	apis := &sdkspecz.SdkApis{
		Invoker: func(_ context.Context, api apiz.Api) (int, error) {
			switch typed := api.(type) {
			case *dszapimodelget.Api:
				typed.Resp = &dszapimodelget.Resp{
					Payload: &dszapimodelget.RespPayload{
						Urls: []*dszapimodelget.ModelFile{
							{Name: "sqlite.bin", Url: tsStorage.URL},
						},
					},
				}
				return 200, nil
			case *tfzapimodelpredict.Api:
				atomic.AddInt32(&predictCalls, 1)
				require.Equal(t, "relevance-fashion-fbt", typed.Req.Params.ModelName)
				require.NotEmpty(t, typed.Req.Payload.Inputs)
				typed.Resp = &tfzapimodelpredict.Resp{
					Payload: &tfzapimodelpredict.RespPayload{
						Outputs: `{"predictions": [0.95, 0.90, 0.85]}`,
					},
				}
				return 200, nil
			case *ingestzapistreamevent.Api:
				require.NotEmpty(t, typed.Req.Payload.Data)
				item := typed.Req.Payload.Data[0]
				if item.Recraw != nil {
					atomic.AddInt32(&recrawCalls, 1)
					require.Equal(t, "relevance-fashion-fbt", item.Recraw.ModelId)
				}
				if item.Recshow != nil {
					atomic.AddInt32(&recshowCalls, 1)
					require.Equal(t, "relevance-fashion-fbt", item.Recshow.ModelId)
				}
				return 200, nil
			default:
				return 404, fmt.Errorf("unexpected api: %s", api.ApiSpec().Id)
			}
		},
	}

	fsStore, err := fszcache.NewFs(urlz.MustParse("file://" + filepath.Join(tmpDir, "cache")))
	require.NoError(t, err)
	downloader := fszcache.NewDownloader(fsStore)

	client := infer.New(infer.Options{
		Apis:       apis,
		Downloader: downloader,
	})

	t.Run("Run executes 3-step pipeline and dispatches recraw", func(t *testing.T) {
		opts := infer.QueryOptions{
			Dataset:   "fashion-ds",
			ModelName: "relevance-fashion-fbt",
			SessionId: "sess-123",
			UserId:    "user-456",
			EventApi:  "ingest-stream-relevance-fashion-event",
			Params: map[string]any{
				"skus": []any{"sku-10"},
			},
			Partitions: map[string]string{
				"store_id": "1",
				"version":  "v1",
			},
		}

		res, err := client.Run(ctx, opts)
		require.NoError(t, err)
		require.NotNil(t, res)
		require.NotEmpty(t, res["rec_id"])
		require.Equal(t, int32(1), atomic.LoadInt32(&predictCalls))
		require.Equal(t, int32(1), atomic.LoadInt32(&recrawCalls))

		// Step 3 output had 3 items
		resultsList, ok := res["results"].([]any)
		require.True(t, ok)
		require.Len(t, resultsList, 3)

		// Apply SelectResults with custom cart filtering callback
		cartFilter := func(req any, res any) any {
			resMap, _ := res.(map[string]any)
			rawList, _ := resMap["results"].([]any)
			var filtered []any
			for _, item := range rawList {
				m := item.(map[string]any)
				if skus, ok := m["skus"].([]any); ok && len(skus) > 0 {
					sku := skus[0].(map[string]any)
					if sku["sku_id"] != "sku-in-cart" {
						filtered = append(filtered, item)
					}
				}
			}
			return map[string]any{"results": filtered}
		}

		selected, err := client.SelectResults(ctx, infer.SelectOptions{
			Dataset:      opts.Dataset,
			ModelName:    opts.ModelName,
			ModelVersion: opts.Partitions["version"],
			SessionId:    opts.SessionId,
			UserId:       opts.UserId,
			RecId:        res["rec_id"].(string),
			EventApi:     opts.EventApi,
			Partitions:   opts.Partitions,
			Req: map[string]any{
				"input": map[string]any{
					"skus": []any{"sku-in-cart"}, // in cart!
				},
			},
			Results:       res,
			SelectResults: cartFilter,
		})
		require.NoError(t, err)
		require.Equal(t, int32(1), atomic.LoadInt32(&recshowCalls))

		shownMap, ok := selected.(map[string]any)
		require.True(t, ok)
		shownList, ok := shownMap["results"].([]any)
		require.True(t, ok)
		// sku-in-cart was filtered out: exactly 2 recommendations left
		require.Len(t, shownList, 2)
	})

	t.Run("Run without event_api returns error", func(t *testing.T) {
		_, err := client.Run(ctx, infer.QueryOptions{
			Dataset:   "fashion-ds",
			ModelName: "relevance-fashion-fbt",
			SessionId: "sess-123",
			UserId:    "user-456",
			Params: map[string]any{
				"skus": []any{"sku-10"},
			},
			Partitions: map[string]string{
				"store_id": "1",
				"version":  "v1",
			},
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "infer: event_api is required")
	})

	t.Run("Run with event_api none skips telemetry", func(t *testing.T) {
		recrawBefore := atomic.LoadInt32(&recrawCalls)
		opts := infer.QueryOptions{
			Dataset:   "fashion-ds",
			ModelName: "relevance-fashion-fbt",
			SessionId: "sess-123",
			UserId:    "user-456",
			EventApi:  "none",
			Params: map[string]any{
				"skus": []any{"sku-10"},
			},
			Partitions: map[string]string{
				"store_id": "1",
				"version":  "v1",
			},
		}

		res, err := client.Run(ctx, opts)
		require.NoError(t, err)
		require.NotNil(t, res)
		require.Equal(t, recrawBefore, atomic.LoadInt32(&recrawCalls))
	})

	t.Run("SelectResults with generic non-sku payload succeeds", func(t *testing.T) {
		genericPayload := map[string]any{
			"scores": []any{0.99, 0.88},
		}
		selected, err := client.SelectResults(ctx, infer.SelectOptions{
			Dataset:      "fashion-ds",
			ModelName:    "m1",
			ModelVersion: "v1",
			SessionId:    "s1",
			UserId:       "u1",
			RecId:        "r1",
			EventApi:     "none",
			SelectResults: func(req any, results any) any {
				return genericPayload
			},
		})
		require.NoError(t, err)
		require.Equal(t, genericPayload, selected)
	})

	t.Run("Run without partitions version returns error", func(t *testing.T) {
		_, err := client.Run(ctx, infer.QueryOptions{
			Dataset:   "fashion-ds",
			ModelName: "relevance-fashion-fbt",
			SessionId: "sess-123",
			UserId:    "user-456",
			EventApi:  "ingest-stream-relevance-fashion-event",
			Params: map[string]any{
				"skus": []any{"sku-10"},
			},
			Partitions: map[string]string{
				"store_id": "1",
				// no version provided
			},
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "partitions['version'] is required")
	})
}

func TestUnitInferExecuteSdkFunc(t *testing.T) {
	ctx := context.Background()
	tmpDir, err := os.MkdirTemp("", "i6-infer-func-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	dbPath := createTestModelSqliteDb(t, tmpDir)
	dbBytes, err := os.ReadFile(dbPath)
	require.NoError(t, err)

	tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", `"etag-db-func"`)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(dbBytes)
	}))
	defer tsStorage.Close()

	apis := &sdkspecz.SdkApis{
		Invoker: func(_ context.Context, api apiz.Api) (int, error) {
			switch typed := api.(type) {
			case *dszapimodelget.Api:
				typed.Resp = &dszapimodelget.Resp{
					Payload: &dszapimodelget.RespPayload{
						Urls: []*dszapimodelget.ModelFile{
							{Name: "sqlite.bin", Url: tsStorage.URL},
						},
					},
				}
				return 200, nil
			case *tfzapimodelpredict.Api:
				typed.Resp = &tfzapimodelpredict.Resp{
					Payload: &tfzapimodelpredict.RespPayload{
						Outputs: `{"predictions": [0.95, 0.90, 0.85]}`,
					},
				}
				return 200, nil
			case *ingestzapistreamevent.Api:
				return 200, nil
			default:
				return 404, nil
			}
		},
	}

	fsStore, err := fszcache.NewFs(urlz.MustParse("file://" + filepath.Join(tmpDir, "cache")))
	require.NoError(t, err)
	downloader := fszcache.NewDownloader(fsStore)

	client := infer.New(infer.Options{
		Apis:       apis,
		Downloader: downloader,
	})

	fn := &inferzrelevancefashionfbt.Func{
		Req: &inferzrelevancefashionfbt.Req{
			Input: &inferzrelevancefashionfbt.ReqInput{
				Dataset:   lakedsz.MustParse("fashion-dataset"),
				SessionId: "sess-999",
				UserId:    "user-888",
				Skus: []*inferzrelevancefashionfbt.Sku{
					{SkuId: "sku-in-cart"}, // in cart
				},
			},
			Partitions: &inferzrelevancefashionfbt.ReqPartitions{
				StoreId: "1",
			},
		},
	}

	status, err := client.Execute(ctx, fn)
	require.NoError(t, err)
	require.Equal(t, 200, status)

	require.NotNil(t, fn.Resp)
	require.NotNil(t, fn.Resp.Output)
	// Pure infer returns all 3 results as-is without domain-specific cart filtering
	require.Len(t, fn.Resp.Output.Results, 3)
	require.Equal(t, 0.95, fn.Resp.Output.Results[0].Rating)
	require.Len(t, fn.Resp.Output.Results[0].Skus, 1)
	require.Equal(t, "sku-rec-1", fn.Resp.Output.Results[0].Skus[0].SkuId)
	require.Equal(t, "sku-in-cart", fn.Resp.Output.Results[1].Skus[0].SkuId)
	require.Equal(t, "sku-rec-2", fn.Resp.Output.Results[2].Skus[0].SkuId)
}
