package client_test

import (
	"compress/gzip"
	"context"
	"database/sql"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistorelist"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthlogout"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignout"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzmetadata"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzaccess"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

type customTokenStore struct {
	val string
}

func (c *customTokenStore) Get(_ context.Context, key string) (string, error) {
	return c.val, nil
}

func (c *customTokenStore) Set(_ context.Context, key string, value string) error {
	c.val = value
	return nil
}

func (c *customTokenStore) Delete(_ context.Context, key string) error {
	c.val = ""
	return nil
}

func (c *customTokenStore) DeletePrefix(_ context.Context, prefix string) error {
	c.val = ""
	return nil
}

func (c *customTokenStore) ListPrefix(_ context.Context, prefix string) (map[string]string, error) {
	return map[string]string{"key": c.val}, nil
}

func (c *customTokenStore) Close() error {
	return nil
}

func TestUnitSdkConstruction(t *testing.T) {
	ctx := t.Context()

	t.Run("Default configuration constructs valid Sdk instance", func(t *testing.T) {
		cfg := sdkspecz.DefaultConfig()
		sdk, err := client.New(ctx, cfg)
		require.NoError(t, err)
		require.NotNil(t, sdk)

		require.Equal(t, sdkspecz.DefaultUrls.Decsuite, sdk.DecsuiteUrl().String())
		require.Equal(t, sdkspecz.DefaultUrls.Tfinfer, sdk.TfinferUrl().String())
		require.Equal(t, sdkspecz.DefaultUrls.Userz, sdk.UserzUrl().String())

		// Verify capability groups
		require.NotNil(t, sdk.Infer())
		require.NotNil(t, sdk.Dash())
		require.NotNil(t, sdk.Ingest())
		require.NotNil(t, sdk.Tokens())
		require.NotNil(t, sdk.Auth())
		require.NotNil(t, sdk.Relevance())
		require.NotNil(t, sdk.Apis())
		require.NotNil(t, sdk.Funcs())
		require.NotNil(t, sdk.Funcs().Infer())
		require.NotNil(t, sdk.Funcs().Dash())
		require.NotNil(t, sdk.Funcs().Ingest())
		require.NotNil(t, sdk.Funcs().Tokens())
		require.NotNil(t, sdk.Funcs().Auth())
		require.NotNil(t, sdk.Funcs().Relevance())
		require.NotNil(t, sdk.TokenStore())
		require.Equal(t, cfg, sdk.Config())
	})

	t.Run("Sandbox preset configuration", func(t *testing.T) {
		cfg := sdkspecz.SandboxConfig()
		sdk, err := client.New(ctx, cfg)
		require.NoError(t, err)
		require.Equal(t, sdkspecz.SandboxUrls.Decsuite, sdk.DecsuiteUrl().String())
	})

	t.Run("Staging preset configuration", func(t *testing.T) {
		cfg := sdkspecz.StagingConfig()
		sdk, err := client.New(ctx, cfg)
		require.NoError(t, err)
		require.Equal(t, sdkspecz.StagingUrls.Tfinfer, sdk.TfinferUrl().String())
	})

	t.Run("With custom token store option", func(t *testing.T) {
		customStore := &customTokenStore{val: "stored-token"}
		sdk, err := client.New(ctx, sdkspecz.DefaultConfig(), client.WithTokenStore(customStore))
		require.NoError(t, err)
		require.Equal(t, customStore, sdk.TokenStore())
	})

	t.Run("ClientForPath correctly routes service URLs", func(t *testing.T) {
		sdk, err := client.New(ctx, sdkspecz.DefaultConfig())
		require.NoError(t, err)

		userClient := sdk.ClientForPath("/api/userz/auth/me")
		require.NotNil(t, userClient)

		modelClient := sdk.ClientForPath("/api/model/predict")
		require.NotNil(t, modelClient)

		decClient := sdk.ClientForPath("/api/dataset/list")
		require.NotNil(t, decClient)
	})
}

func TestUnitSdkExecutionPipelines(t *testing.T) {
	ctx := t.Context()

	t.Run("Apis dispatches HTTP requests through Sdk.Apis()", func(t *testing.T) {
		var receivedAuth string
		tsUserz := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			receivedAuth = r.Header.Get("Authorization")
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{}`))
		}))
		defer tsUserz.Close()

		cfg := sdkspecz.DefaultConfig()
		cfg.Token = "my-initial-token"
		cfg.Urls.Userz = tsUserz.URL

		sdk, err := client.New(ctx, cfg)
		require.NoError(t, err)

		api := &userapiauthlogout.Api{}
		status, err := sdk.Apis().User().AuthLogout(ctx, api)
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, status)
		require.Equal(t, "Bearer my-initial-token", receivedAuth)
	})

	t.Run("Relevance executes dashboard workflow via Dash runner", func(t *testing.T) {
		tmpDir, err := os.MkdirTemp("", "sdk-dash-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		dbPath := filepath.Join(tmpDir, "dash.sqlite")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)
		_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
		require.NoError(t, err)
		_, err = db.Exec(`
			INSERT INTO namedqueries (name, query) VALUES 
			('relevance-fashion-dash-funnel', 'SELECT json_object("results", json_object("rows", json_array(json_object("event_type", "view", "qt_events", "999")))) AS ret')
		`)
		require.NoError(t, err)
		db.Close()

		dbBytes, err := os.ReadFile(dbPath)
		require.NoError(t, err)

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-dash"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(dbBytes)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
		}))
		defer tsDecsuite.Close()

		cfg := sdkspecz.DefaultConfig()
		cfg.Urls.Decsuite = tsDecsuite.URL
		cfg.CacheUrl = "file://" + filepath.Join(tmpDir, "cache")

		sdk, err := client.New(ctx, cfg)
		require.NoError(t, err)

		fn := &relevancefashiondashfunnel.Func{
			Req: &relevancefashiondashfunnel.Req{
				Input: &relevancefashiondashfunnel.ReqInput{
					Dataset: lakedsz.MustParse("fashion-dataset"),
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
		require.Equal(t, "999", fn.Resp.Output.Results.Rows[0].QtEvents)
	})

	t.Run("Relevance executes inference workflow via Infer runner", func(t *testing.T) {
		tmpDir, err := os.MkdirTemp("", "sdk-infer-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		dbPath := filepath.Join(tmpDir, "model.sqlite")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)
		_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
		require.NoError(t, err)
		_, err = db.Exec(`
			INSERT INTO namedqueries (name, query) VALUES 
			('relevance-fashion-fbt-input', 'SELECT json_object("tensors", ?1) AS ret'),
			('relevance-fashion-fbt-output', 'SELECT json_object("results", json_array(json_object("rating", 0.99, "skus", json_array(json_object("sku_id", "rec-item-1"))))) AS ret')
		`)
		require.NoError(t, err)
		db.Close()

		dbBytes, err := os.ReadFile(dbPath)
		require.NoError(t, err)

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-model"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(dbBytes)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/model-signed-get/") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		tsTfinfer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"outputs":"{\"scores\":[0.99]}"}`))
		}))
		defer tsTfinfer.Close()

		cfg := sdkspecz.DefaultConfig()
		cfg.Urls.Decsuite = tsDecsuite.URL
		cfg.Urls.Tfinfer = tsTfinfer.URL
		cfg.CacheUrl = "file://" + filepath.Join(tmpDir, "cache")

		sdk, err := client.New(ctx, cfg)
		require.NoError(t, err)

		fn := &inferzrelevancefashionfbt.Func{
			Req: &inferzrelevancefashionfbt.Req{
				Input: &inferzrelevancefashionfbt.ReqInput{
					Dataset:   lakedsz.MustParse("fashion-ds"),
					SessionId: "session-123",
					UserId:    "user-456",
					Skus: []*inferzrelevancefashionfbt.Sku{
						{SkuId: "cart-sku"},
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
		require.Equal(t, 0.99, fn.Resp.Output.Results[0].Rating)
		require.Len(t, fn.Resp.Output.Results[0].Skus, 1)
		require.Equal(t, "rec-item-1", fn.Resp.Output.Results[0].Skus[0].SkuId)
	})

	t.Run("Ingest uploads streams via Sdk.Ingest()", func(t *testing.T) {
		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			require.Equal(t, http.MethodPut, r.Method)
			gr, err := gzip.NewReader(r.Body)
			require.NoError(t, err)
			body, err := io.ReadAll(gr)
			require.NoError(t, err)
			require.Equal(t, []byte("ingest test data"), body)
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(fmt.Sprintf(`{"ingest_id":"test-ingest-token","uploads":[%q]}`, tsStorage.URL)))
		}))
		defer tsDecsuite.Close()

		cfg := sdkspecz.DefaultConfig()
		cfg.Urls.Decsuite = tsDecsuite.URL

		sdk, err := client.New(ctx, cfg, client.WithHttpOptions(httpzclient.Options{
			GetClient: func(_ context.Context) *http.Client {
				return tsStorage.Client()
			},
		}))
		require.NoError(t, err)

		stream := ingest.FromString("ingest test data")
		res, err := sdk.Ingest().Upload(ctx, ingest.UploadOptions{
			Dataset: "orders",
			Table:   "events",
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{stream},
		})
		require.NoError(t, err)
		require.Equal(t, "test-ingest-token", res.IngestId)
		require.Equal(t, 1, res.Count)
	})

	t.Run("Tokens manager refreshes and provides tokens via Sdk.Tokens()", func(t *testing.T) {
		sdk, err := client.New(ctx, sdkspecz.DefaultConfig())
		require.NoError(t, err)

		require.NotNil(t, sdk.Tokens())
		err = sdk.Tokens().SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken: "my-valid-token",
		})
		require.NoError(t, err)

		tok, err := sdk.Tokens().GetValidAccessToken(ctx)
		require.NoError(t, err)
		require.Equal(t, "my-valid-token", tok)
	})

	t.Run("Sample returns sample documentation data via Sdk.Sample()", func(t *testing.T) {
		sdk, err := client.New(ctx, sdkspecz.DefaultConfig())
		require.NoError(t, err)

		sample := sdk.Sample(&dszapistorelist.Api{})
		require.NotNil(t, sample)
	})
}

func TestUnitSdkFuncsRouting(t *testing.T) {
	ctx := t.Context()
	sdk, err := client.New(ctx, sdkspecz.DefaultConfig())
	require.NoError(t, err)

	t.Run("Tokens.Access executes through Sdk.Funcs()", func(t *testing.T) {
		err := sdk.Tokens().SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken: "funcs-user-token",
		})
		require.NoError(t, err)

		fn := &tokenzaccess.Func{}
		status, err := sdk.Funcs().Tokens().Access(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Equal(t, "funcs-user-token", fn.Resp.Output.AccessToken)
	})

	t.Run("Tokens.Register executes through Sdk.Funcs()", func(t *testing.T) {
		fn := &tokenzregister.Func{
			Req: &tokenzregister.Req{
				Input: &tokenzregister.ReqInput{
					Token:   "dummy-jwt.eyJzdWIiOiJ1c3JfMTIzIiwiZXhwIjoxODk1MDAwMDAwfQ.sig",
					Offline: true,
				},
			},
		}
		status, err := sdk.Funcs().Tokens().Register(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Equal(t, "user_access", fn.Resp.Output.Type)
		require.Equal(t, "usr_123", fn.Resp.Output.UserId)
	})

	t.Run("Sdk.RegisterToken convenience method", func(t *testing.T) {
		res, err := sdk.RegisterToken(ctx, "dummy-jwt.eyJzdWIiOiJ1c3JfNDU2IiwiZXhwIjoxODk1MDAwMDAwfQ.sig", tokens.IngestOptions{Offline: true})
		require.NoError(t, err)
		require.Equal(t, tokens.TokenTypeUserAccess, res.Type)
		require.Equal(t, "usr_456", res.UserId)
	})

	t.Run("Auth.SignOut executes through Sdk.Funcs()", func(t *testing.T) {
		fn := &authzsignout.Func{}
		status, err := sdk.Funcs().Auth().SignOut(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.True(t, fn.Resp.Output.Ok)
	})

	t.Run("Ingest.Upload validates input through Sdk.Funcs()", func(t *testing.T) {
		fn := &ingestzupload.Func{}
		status, err := sdk.Funcs().Ingest().Upload(ctx, fn)
		require.Error(t, err)
		require.Equal(t, 400, status)
	})

	t.Run("Infer.Run validates input through Sdk.Funcs()", func(t *testing.T) {
		fn := &inferzrun.Func{}
		status, err := sdk.Funcs().Infer().Run(ctx, fn)
		require.Error(t, err)
		require.Equal(t, 400, status)
	})

	t.Run("Infer.Metadata validates input through Sdk.Funcs()", func(t *testing.T) {
		fn := &inferzmetadata.Func{}
		status, err := sdk.Funcs().Infer().Metadata(ctx, fn)
		require.Error(t, err)
		require.Equal(t, 400, status)
	})

	t.Run("Dash.Query validates input through Sdk.Funcs()", func(t *testing.T) {
		fn := &dashzquery.Func{}
		status, err := sdk.Funcs().Dash().Query(ctx, fn)
		require.Error(t, err)
		require.Equal(t, 400, status)
	})
}
