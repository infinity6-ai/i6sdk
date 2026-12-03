package client_test

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkgoblasting/client"
	"github.com/infinity6-ai/i6sdk/sdkgoblasting/dash"
	"github.com/infinity6-ai/i6sdk/sdkgoblasting/infer"
	"github.com/infinity6-ai/i6sdk/sdkgoblasting/ingest"
	"github.com/infinity6-ai/i6sdk/sdkgoblasting/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createComprehensiveTestDb(t *testing.T, dir string) (string, string) {
	t.Helper()

	dashDbPath := filepath.Join(dir, "dash.sqlite")
	dDb, err := sql.Open("sqlite", dashDbPath)
	require.NoError(t, err)
	_, err = dDb.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)
	_, err = dDb.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		('product-relevance-fashion-dash-funnel', 'SELECT json_object("results", json_object("rows", json_array(json_object("event_type", "view", "qt_events", "100")))) AS ret'),
		('dash-sales-summary', 'SELECT json_object("total_sales", 1500) AS ret')
	`)
	require.NoError(t, err)
	dDb.Close()

	modelDbPath := filepath.Join(dir, "model.sqlite")
	mDb, err := sql.Open("sqlite", modelDbPath)
	require.NoError(t, err)
	_, err = mDb.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)
	_, err = mDb.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		('model-relevance-fashion-fbt-input', 'SELECT json_object("tensors", ?1) AS ret'),
		('model-relevance-fashion-fbt-output', 'SELECT json_object("results", json_array(json_object("rating", 0.98, "skus", json_array(json_object("sku_id", "rec-sku-alpha"))))) AS ret')
	`)
	require.NoError(t, err)
	mDb.Close()

	return dashDbPath, modelDbPath
}

func TestUnitSdkEndToEndCohesiveFlow(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()

	dashPath, modelPath := createComprehensiveTestDb(t, tmpDir)
	dashBytes, err := os.ReadFile(dashPath)
	require.NoError(t, err)
	modelBytes, err := os.ReadFile(modelPath)
	require.NoError(t, err)

	// Mock GCS / Storage server serving blobs
	tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			if strings.Contains(r.URL.Path, "dash") {
				w.Header().Set("ETag", `"etag-dash-v1"`)
				_, _ = w.Write(dashBytes)
			} else if strings.Contains(r.URL.Path, "model") {
				w.Header().Set("ETag", `"etag-model-v1"`)
				_, _ = w.Write(modelBytes)
			} else {
				http.NotFound(w, r)
			}
		case http.MethodPut:
			w.WriteHeader(http.StatusOK)
		}
	}))
	defer tsStorage.Close()

	var apiAuthChecks int32
	var tfPredictCalls int32
	var signedUrlCalls int32
	var modelGetCalls int32
	var ingestUrlCalls int32

	// Central API mock server for decsuite, tfinfer, and userz
	tsBackend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		// 1. Userz APIs
		if strings.HasPrefix(r.URL.Path, "/api/userz/auth/me") {
			atomic.AddInt32(&apiAuthChecks, 1)
			auth := r.Header.Get("Authorization")
			if auth == "" {
				w.WriteHeader(http.StatusUnauthorized)
				return
			}
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"user_id":"usr_e2e_123"}`))
			return
		}
		if strings.HasPrefix(r.URL.Path, "/api/userz/token/check") {
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"diagnostics":{"user_id":"usr_e2e_123","expires_at":1895000000}}`))
			return
		}

		// 2. TfInfer APIs
		if strings.Contains(r.URL.Path, "/predict") {
			atomic.AddInt32(&tfPredictCalls, 1)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"outputs":"{\"scores\":[0.98]}"}`))
			return
		}

		// 3. Decsuite APIs
		if strings.Contains(r.URL.Path, "/model-signed-get") {
			atomic.AddInt32(&modelGetCalls, 1)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL+"/model.bin")))
			return
		}
		if strings.Contains(r.URL.Path, "/signed-url") {
			atomic.AddInt32(&signedUrlCalls, 1)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"url":%q}]}`, tsStorage.URL+"/dash.bin")))
			return
		}
		if strings.Contains(r.URL.Path, "/get-url") {
			atomic.AddInt32(&ingestUrlCalls, 1)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(fmt.Sprintf(`{"uploads":[%q],"ingest_id":"ingest-e2e-token"}`, tsStorage.URL+"/upload-put")))
			return
		}

		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{}`))
	}))
	defer tsBackend.Close()

	// Initialize Sdk instance pointing to mock backend
	cfg := sdkspecz.DefaultConfig()
	cfg.Urls.Decsuite = tsBackend.URL
	cfg.Urls.Tfinfer = tsBackend.URL
	cfg.Urls.Userz = tsBackend.URL
	cfg.CacheUrl = "file://" + filepath.Join(tmpDir, "cache")

	sdk, err := client.New(ctx, cfg, client.WithHttpOptions(httpzclient.Options{
		GetClient: func(_ context.Context) *http.Client {
			return tsBackend.Client()
		},
	}))
	require.NoError(t, err)
	require.NotNil(t, sdk)

	t.Run("Step 1: Ingest user credentials into Sdk.Tokens()", func(t *testing.T) {
		ingestRes, err := sdk.Tokens().IngestToken(ctx, "ey-jwt-user-token.eyJzdWIiOiJ1c3JfZTJlXzEyMyJ9.sig", tokens.IngestOptions{Offline: true})
		require.NoError(t, err)
		require.Equal(t, tokens.TokenTypeUserAccess, ingestRes.Type)
		require.Equal(t, "usr_e2e_123", ingestRes.UserId)

		token, err := sdk.Tokens().GetValidAccessToken(ctx)
		require.NoError(t, err)
		require.Equal(t, "ey-jwt-user-token.eyJzdWIiOiJ1c3JfZTJlXzEyMyJ9.sig", token)
	})

	t.Run("Step 2: Dispatch authenticated HTTP API via Sdk.Apis()", func(t *testing.T) {
		api := &userapiauthme.Api{}
		status, err := sdk.Apis().User().AuthMe(ctx, api)
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, status)
		require.Equal(t, int32(1), atomic.LoadInt32(&apiAuthChecks))
	})

	t.Run("Step 3: Execute analytical query via Sdk.Dash()", func(t *testing.T) {
		type SalesResult struct {
			TotalSales int `json:"total_sales"`
		}
		var out SalesResult
		err := sdk.Dash().QueryInto(ctx, &out, dash.QueryOptions{
			Dataset:   "store-dataset",
			Table:     "results.dash",
			DashName:  "dash-sales-summary",
			SqliteUrl: tsStorage.URL + "/dash.bin",
		})
		require.NoError(t, err)
		require.Equal(t, 1500, out.TotalSales)
	})

	t.Run("Step 4: Execute analytical dashboard workflow via Sdk.Relevance()", func(t *testing.T) {
		fn := &relevancefashiondashfunnel.Func{
			Req: &relevancefashiondashfunnel.Req{
				Input: &relevancefashiondashfunnel.ReqInput{
					Dataset: lakedsz.MustParse("store-dataset"),
				},
				Partitions: &relevancefashiondashfunnel.ReqPartitions{
					StoreId: "1",
				},
			},
		}

		status, err := sdk.Relevance().FashionDashFunnelV1(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Len(t, fn.Resp.Output.Results.Rows, 1)
		require.Equal(t, "view", fn.Resp.Output.Results.Rows[0].EventType)
		require.Equal(t, "100", fn.Resp.Output.Results.Rows[0].QtEvents)
	})

	t.Run("Step 5: Execute ML model inference query via Sdk.Infer()", func(t *testing.T) {
		opts := infer.QueryOptions{
			Dataset:   "store-dataset",
			ModelName: "relevance-fashion-fbt",
			SessionId: "session-xyz",
			UserId:    "usr_e2e_123",
			EventApi:  "none",
			Params: map[string]any{
				"skus": []any{"sku-source-1"},
			},
			Partitions: map[string]string{
				"version":  "v1",
				"store_id": "1",
			},
			SqliteUrl: tsStorage.URL + "/model.bin",
		}

		results, err := sdk.Infer().Run(ctx, opts)
		require.NoError(t, err)
		require.NotNil(t, results)
		require.NotEmpty(t, results["rec_id"])
		require.Equal(t, int32(1), atomic.LoadInt32(&tfPredictCalls))
	})

	t.Run("Step 6: Execute ML model product workflow via Sdk.Relevance()", func(t *testing.T) {
		fn := &inferzrelevancefashionfbt.Func{
			Req: &inferzrelevancefashionfbt.Req{
				Input: &inferzrelevancefashionfbt.ReqInput{
					Dataset:   lakedsz.MustParse("store-dataset"),
					SessionId: "session-xyz",
					UserId:    "usr_e2e_123",
					Skus: []*inferzrelevancefashionfbt.Sku{
						{SkuId: "sku-source-1"},
					},
				},
				Partitions: &inferzrelevancefashionfbt.ReqPartitions{
					StoreId: "1",
				},
			},
		}

		status, err := sdk.Relevance().FashionFbtV1(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Len(t, fn.Resp.Output.Results, 1)
		require.Equal(t, 0.98, fn.Resp.Output.Results[0].Rating)
		require.Equal(t, "rec-sku-alpha", fn.Resp.Output.Results[0].Skus[0].SkuId)
	})

	t.Run("Step 7: Ingest data stream via Sdk.Ingest()", func(t *testing.T) {
		stream := ingest.FromString("stream payload e2e")
		res, err := sdk.Ingest().Upload(ctx, ingest.UploadOptions{
			Dataset: "store-dataset",
			Table:   "events",
			Streams: []ingest.StreamItem{stream},
		})
		require.NoError(t, err)
		require.Equal(t, "ingest-e2e-token", res.IngestId)
		require.Equal(t, 1, res.Count)
	})
}
