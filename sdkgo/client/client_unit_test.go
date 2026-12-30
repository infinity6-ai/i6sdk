package client_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/infinity6-ai/i6sdk/sdkgo/config"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitClientConstruction(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		opts       []client.Option
		wantEnv    config.Environment
		wantToken  string
		wantDecUrl string
		wantErr    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cli, err := client.New(ctx, s.opts...)
		if s.wantErr != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErr)
			require.Nil(t, cli)
			return
		}
		require.NoError(t, err)
		require.NotNil(t, cli)
		require.Equal(t, s.wantEnv, cli.Config().Environment)
		require.Equal(t, s.wantDecUrl, cli.DecsuiteUrl().String())
		tok, _ := cli.Token(ctx)
		require.Equal(t, s.wantToken, tok)
		require.NotNil(t, cli.Apis())
		require.NotNil(t, cli.DecsuiteClient())
		require.NotNil(t, cli.TfinferClient())
		require.NotNil(t, cli.UserzClient())
		require.Equal(t, cli.DecsuiteUrl(), cli.BaseUrl())
	}

	t.Run("Default configuration constructs valid client", func(t *testing.T) {
		check(t, testScenario{
			opts:       nil,
			wantEnv:    config.EnvProduction,
			wantToken:  "",
			wantDecUrl: config.ProductionUrls.Decsuite,
		})
	})

	t.Run("Client with custom token option", func(t *testing.T) {
		check(t, testScenario{
			opts:       []client.Option{client.WithToken("bearer-secret-123")},
			wantEnv:    config.EnvProduction,
			wantToken:  "bearer-secret-123",
			wantDecUrl: config.ProductionUrls.Decsuite,
		})
	})

	t.Run("Client with sandbox environment", func(t *testing.T) {
		check(t, testScenario{
			opts:       []client.Option{client.WithEnvironment(config.EnvSandbox)},
			wantEnv:    config.EnvSandbox,
			wantToken:  "",
			wantDecUrl: config.SandboxUrls.Decsuite,
		})
	})

	t.Run("Client with invalid URL fails", func(t *testing.T) {
		badCfg := config.Default()
		badCfg.Urls.Decsuite = "://bad-url"
		check(t, testScenario{
			opts:    []client.Option{client.WithConfig(badCfg)},
			wantErr: "invalid decsuite url",
		})
	})
}

func TestUnitClientConstructionHelpers(t *testing.T) {
	ctx := t.Context()

	t.Run("NewWithConfig applies custom config", func(t *testing.T) {
		cfg := config.Staging()
		cfg.Token = "stg-token"
		cli, err := client.NewWithConfig(ctx, cfg)
		require.NoError(t, err)
		require.NotNil(t, cli)
		require.Equal(t, config.EnvStaging, cli.Config().Environment)
		tok, _ := cli.Token(ctx)
		require.Equal(t, "stg-token", tok)
	})

	t.Run("NewFromSpec applies sdkspecz SdkConfig", func(t *testing.T) {
		spec := sdkspecz.SandboxConfig()
		spec.Token = "sandbox-token"
		cli, err := client.NewFromSpec(ctx, spec)
		require.NoError(t, err)
		require.NotNil(t, cli)
		require.Equal(t, config.SandboxUrls.Decsuite, cli.DecsuiteUrl().String())
		tok, _ := cli.Token(ctx)
		require.Equal(t, "sandbox-token", tok)
	})
}

func TestUnitClientPathRouting(t *testing.T) {
	ctx := t.Context()
	cli, err := client.New(ctx)
	require.NoError(t, err)

	type testScenario struct {
		path       string
		wantClient *httpzclient.Client
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		target := cli.ClientForPath(s.path)
		require.NotNil(t, target)
		require.Same(t, s.wantClient, target)
	}

	t.Run("Userz endpoints route to UserzClient", func(t *testing.T) {
		check(t, testScenario{
			path:       "/api/userz/auth/me",
			wantClient: cli.UserzClient(),
		})
	})

	t.Run("Model endpoints route to TfinferClient", func(t *testing.T) {
		check(t, testScenario{
			path:       "/api/model/predict",
			wantClient: cli.TfinferClient(),
		})
	})

	t.Run("Dataset endpoints route to DecsuiteClient", func(t *testing.T) {
		check(t, testScenario{
			path:       "/api/dataset/list",
			wantClient: cli.DecsuiteClient(),
		})
	})
}

func TestUnitClientRequestExecution(t *testing.T) {
	ctx := t.Context()

	var receivedAuthHeader string
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		receivedAuthHeader = r.Header.Get("Authorization")
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"items": []}`))
	}))
	defer ts.Close()

	tsUrl, err := urlz.Parse(ts.URL)
	require.NoError(t, err)

	customUrls := config.Urls{
		Decsuite: tsUrl.String(),
		Tfinfer:  tsUrl.String(),
		Userz:    tsUrl.String(),
	}

	type testScenario struct {
		opts       []client.Option
		callCtx    context.Context
		wantBearer string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		receivedAuthHeader = ""

		cli, err := client.New(ctx, append(s.opts, client.WithUrls(customUrls))...)
		require.NoError(t, err)

		api := &dszapidatasetlist.Api{}
		_, err = cli.Do(s.callCtx, api)
		require.NoError(t, err)
		require.Equal(t, s.wantBearer, receivedAuthHeader)
	}

	t.Run("Injects bearer token from WithToken option", func(t *testing.T) {
		check(t, testScenario{
			opts:       []client.Option{client.WithToken("static-token-abc")},
			callCtx:    ctx,
			wantBearer: "Bearer static-token-abc",
		})
	})

	t.Run("Explicit Authorization header takes precedence", func(t *testing.T) {
		receivedAuthHeader = ""
		cli, err := client.New(ctx, client.WithUrls(customUrls), client.WithToken("static-token-abc"))
		require.NoError(t, err)

		req, err := httpzrequest.Format("GET", "/api/ds/dataset/list", nil)
		require.NoError(t, err)
		req.Headers.Set("Authorization", "Bearer override-token-xyz")

		_, err = cli.DecsuiteClient().Do(ctx, req)
		require.NoError(t, err)
		require.Equal(t, "Bearer override-token-xyz", receivedAuthHeader)
	})

	t.Run("Public auth endpoint suppresses Authorization header", func(t *testing.T) {
		receivedAuthHeader = ""
		cli, err := client.New(ctx, client.WithUrls(customUrls), client.WithToken("static-token-abc"))
		require.NoError(t, err)

		api := &userapiauthrefresh.Api{
			Req: &userapiauthrefresh.Req{
				Payload: &userapiauthrefresh.ReqPayload{
					RefreshToken: "my-refresh-token",
				},
			},
		}
		_, err = cli.Do(ctx, api)
		require.NoError(t, err)
		require.Empty(t, receivedAuthHeader)
	})

	t.Run("Propagates error when dataset token derivation fails for dataset route", func(t *testing.T) {
		memStore := tokens.NewMemoryStore()
		require.NoError(t, memStore.Set(ctx, tokens.UserTokenKey, `{"user_id":"u-123","user_access_token":"user-jwt"}`))
		cli, err := client.New(ctx, client.WithUrls(customUrls), client.WithTokenStore(memStore))
		require.NoError(t, err)

		req, err := httpzrequest.Format("GET", "/api/ds/dataset/testds/solutions", nil)
		require.NoError(t, err)

		_, err = cli.DecsuiteClient().Do(ctx, req)
		require.Error(t, err)
		require.Contains(t, err.Error(), "failed to retrieve dataset authorization token for \"testds\"")
	})

	t.Run("Custom TokenProvider is invoked", func(t *testing.T) {
		provider := client.TokenFunc(func(c context.Context) (string, error) {
			return "dynamic-token-456", nil
		})
		check(t, testScenario{
			opts:       []client.Option{client.WithTokenProvider(provider)},
			callCtx:    ctx,
			wantBearer: "Bearer dynamic-token-456",
		})
	})

	t.Run("Sample returns sample value", func(t *testing.T) {
		cli, err := client.New(ctx, client.WithUrls(customUrls))
		require.NoError(t, err)
		sample := cli.Sample(&userapiauthme.Api{})
		require.NotNil(t, sample)
	})

	t.Run("Auth refresh requests automatically skip auth injection", func(t *testing.T) {
		providerCalled := false
		provider := client.TokenFunc(func(c context.Context) (string, error) {
			providerCalled = true
			return "should-not-be-called", nil
		})

		cli, err := client.New(ctx,
			client.WithUrls(customUrls),
			client.WithTokenProvider(provider),
		)
		require.NoError(t, err)

		refreshApi := &userapiauthrefresh.Api{
			Req: &userapiauthrefresh.Req{
				Payload: &userapiauthrefresh.ReqPayload{
					RefreshToken: "my-refresh-token",
				},
			},
		}

		receivedAuthHeader = ""
		_, _ = cli.Do(ctx, refreshApi)

		require.False(t, providerCalled, "TokenProvider should not be called for refresh requests")
		require.Empty(t, receivedAuthHeader, "Authorization header should be omitted for refresh requests")
	})
}

func TestUnitClientInferIntegration(t *testing.T) {
	ctx := t.Context()

	t.Run("Infer client is initialized by default", func(t *testing.T) {
		cli, err := client.New(ctx)
		require.NoError(t, err)
		require.NotNil(t, cli.Lowlevel().Infer())
	})

	t.Run("Custom infer options are wired", func(t *testing.T) {
		providerCalled := false
		provider := infer.DBProviderFunc(func(_ context.Context, _, _ string, _ map[string]string) (*sql.DB, error) {
			providerCalled = true
			return nil, nil
		})

		predictorCalled := false
		predictor := infer.PredictorFunc(func(_ context.Context, _, _, _ string, _ map[string]string, _ string) (string, error) {
			predictorCalled = true
			return "", nil
		})

		sinkCalled := false
		sink := infer.EventSinkFunc{
			OnTableEvent: func(_ context.Context, _ laketbnamez.TableName, _ any) error {
				sinkCalled = true
				return nil
			},
		}

		cli, err := client.New(ctx,
			client.WithInferDBProvider(provider),
			client.WithInferPredictor(predictor),
			client.WithInferEventSink(sink),
		)
		require.NoError(t, err)
		require.NotNil(t, cli.Lowlevel().Infer())
		require.False(t, providerCalled)
		require.False(t, predictorCalled)
		require.False(t, sinkCalled)
	})
}

func TestUnitClientApi(t *testing.T) {
	ctx := t.Context()
	cfg := config.Config{
		Urls: config.Urls{
			Decsuite: "http://localhost:8080",
			Tfinfer:  "http://localhost:8081",
			Userz:    "http://localhost:8082",
		},
	}
	cli, err := client.NewWithConfig(ctx, cfg)
	require.NoError(t, err)

	t.Run("c.Apis().Api creates fresh API instance", func(t *testing.T) {
		api, err := cli.Apis().Api("user-auth-me-get")
		require.NoError(t, err)
		require.NotNil(t, api)
		require.Equal(t, "user-auth-me-get", api.ApiSpec().Id)
	})

	t.Run("c.Apis().Api creates fresh API instance for dataset list", func(t *testing.T) {
		api, err := cli.Apis().Api("dataset-datasets-list")
		require.NoError(t, err)
		require.NotNil(t, api)
		require.Equal(t, "dataset-datasets-list", api.ApiSpec().Id)
	})

	t.Run("c.Api returns error for non-existent API", func(t *testing.T) {
		api, err := cli.Api("non-existent-api")
		require.Error(t, err)
		require.Nil(t, api)
	})

	t.Run("c.Ingest, c.Lowlevel().Downloader, and c.Lowlevel().Cache are initialized by default", func(t *testing.T) {
		require.NotNil(t, cli.Ingest())
		require.NotNil(t, cli.Lowlevel().Downloader())
		require.NotNil(t, cli.Lowlevel().Cache())
	})

	t.Run("c.Ingest client is distinct from DecsuiteClient and has no BaseUrl", func(t *testing.T) {
		require.NotNil(t, cli.Ingest())
		require.NotEqual(t, cli.DecsuiteClient(), cli.Ingest().Client())
		require.Nil(t, cli.Ingest().Client().Options.BaseUrl)
	})
}

func TestUnitClientCache(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()

	cfg := config.Config{
		Urls: config.Urls{
			Decsuite: "http://localhost:8080",
			Tfinfer:  "http://localhost:8081",
			Userz:    "http://localhost:8082",
		},
		CacheUrl: "file://" + filepath.Clean(tmpDir),
	}
	cli, err := client.NewWithConfig(ctx, cfg)
	require.NoError(t, err)
	require.NotNil(t, cli.Lowlevel().Cache())
	require.Equal(t, filepath.Clean(tmpDir), cli.Lowlevel().Cache().Path())

	t.Run("Wipe clears local cache store", func(t *testing.T) {
		sampleFile := filepath.Join(tmpDir, "test.txt")
		err := os.WriteFile(sampleFile, []byte("data"), 0644)
		require.NoError(t, err)
		require.FileExists(t, sampleFile)

		err = cli.Lowlevel().Cache().Wipe(ctx)
		require.NoError(t, err)
		require.NoFileExists(t, sampleFile)
	})
}

func TestUnitExtractDatasetFromPath(t *testing.T) {
	type testScenario struct {
		path     string
		want     string
		panicMsg string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.panicMsg != "" {
			defer func() {
				r := recover()
				require.NotNil(t, r, "expected panic for path: %s", s.path)
				require.Contains(t, fmt.Sprint(r), s.panicMsg)
			}()
			client.ExtractDatasetFromPath(s.path)
			return
		}
		got := client.ExtractDatasetFromPath(s.path)
		require.Equal(t, s.want, got)
	}

	t.Run("Extracts dataset when parts[2] is dataset", func(t *testing.T) {
		check(t, testScenario{
			path: "/api/ds/dataset/dectest/store/list",
			want: "dectest",
		})
	})

	t.Run("Extracts dataset for model path when parts[2] is dataset", func(t *testing.T) {
		check(t, testScenario{
			path: "/api/model/dataset/dectest/relevance-fashion-fbt/v1/predict",
			want: "dectest",
		})
	})

	t.Run("Extracts dataset for pipe path when parts[2] is dataset", func(t *testing.T) {
		check(t, testScenario{
			path: "/api/pipe/dataset/dectest/start/main",
			want: "dectest",
		})
	})

	t.Run("Returns empty when parts[2] is not dataset", func(t *testing.T) {
		check(t, testScenario{
			path: "/api/dataset/model-signed-get",
			want: "",
		})
	})

	t.Run("Panics when parts[2] is dataset but next part is missing", func(t *testing.T) {
		check(t, testScenario{
			path:     "/api/ds/dataset",
			panicMsg: "/dataset not followed by /{dataset}",
		})
	})

	t.Run("Panics when path is empty", func(t *testing.T) {
		check(t, testScenario{
			path:     "",
			panicMsg: "path absolute flag",
		})
	})

	t.Run("Panics when path is not absolute", func(t *testing.T) {
		check(t, testScenario{
			path:     "api/ds/dataset/dectest",
			panicMsg: "path absolute flag",
		})
	})

	t.Run("Returns empty for short paths without dataset at parts[2]", func(t *testing.T) {
		check(t, testScenario{
			path: "/api/userz/auth/me",
			want: "",
		})
	})
}

func TestUnitClientIngestUpload(t *testing.T) {
	ctx := t.Context()

	var putAuthHeader string
	var putCount int32

	storageSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPut {
			atomic.AddInt32(&putCount, 1)
			putAuthHeader = r.Header.Get("Authorization")
			w.WriteHeader(http.StatusOK)
			return
		}
		http.NotFound(w, r)
	}))
	defer storageSrv.Close()

	decSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost && r.URL.Path == "/api/ingest/dataset/test-dataset/get-url" {
			w.Header().Set("Content-Type", "application/json")
			resp := &ingestzapigeturl.RespPayload{
				IngestId: "ing_123",
				Uploads:  []string{storageSrv.URL + "/upload/part-0"},
			}
			_ = json.NewEncoder(w).Encode(resp)
			return
		}
		http.NotFound(w, r)
	}))
	defer decSrv.Close()

	cfg := config.Config{
		Urls: config.Urls{
			Decsuite: decSrv.URL,
			Tfinfer:  "http://localhost:8081",
			Userz:    "http://localhost:8082",
		},
		Token: "test-token-secret",
	}

	cli, err := client.NewWithConfig(ctx, cfg)
	require.NoError(t, err)

	res, err := cli.Ingest().Upload(ctx, ingest.UploadOptions{
		Dataset: "test-dataset",
		Table:   "relevance-fashion-catalog",
		Format:  ingest.FormatJsonlGzip,
		Streams: []ingest.StreamItem{
			ingest.FromString(`{"id": 1}`),
		},
	})
	require.NoError(t, err)
	require.Equal(t, "ing_123", res.IngestId)
	require.Equal(t, int32(1), atomic.LoadInt32(&putCount))
	require.Empty(t, putAuthHeader, "upload PUT to external storage must not leak Authorization header")
}

func TestUnitClientUnifiedTransport(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		scenarioName string
		run          func(t *testing.T, cli *client.Client, serverURL string)
	}

	var interceptedHeaders []string
	var filterCallCount int32

	customFilter := func(reqCtx context.Context, req *httpzrequest.Req, next httpzclient.Handler) (*httpzclient.Resp, error) {
		atomic.AddInt32(&filterCallCount, 1)
		req.Headers.Set("X-Custom-Client-Filter", "applied-globally")
		return next(reqCtx, req)
	}

	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		interceptedHeaders = append(interceptedHeaders, r.Header.Get("X-Custom-Client-Filter"))
		w.Header().Set("ETag", `"etag-transport-1"`)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("mock-bundle"))
	}))
	defer ts.Close()

	cfg := config.Config{
		Urls: config.Urls{
			Decsuite: ts.URL,
			Tfinfer:  ts.URL,
			Userz:    ts.URL,
		},
		Token: "test-unified-token",
	}

	cli, err := client.New(ctx,
		client.WithConfig(cfg),
		client.WithHttpFilter(customFilter),
	)
	require.NoError(t, err)
	require.NotNil(t, cli)

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		s.run(t, cli, ts.URL)
	}

	t.Run("Downloader intercepts requests with configured client filter", func(t *testing.T) {
		check(t, testScenario{
			scenarioName: "Downloader inherits global filter",
			run: func(t *testing.T, c *client.Client, srvURL string) {
				dl := c.Lowlevel().Downloader()
				require.NotNil(t, dl)

				path, err := dl.Update(ctx, "test-unified-asset", srvURL+"/sqlite.bin", 0, nil)
				require.NoError(t, err)
				require.NotEmpty(t, path)
				require.GreaterOrEqual(t, atomic.LoadInt32(&filterCallCount), int32(1))
				require.Contains(t, interceptedHeaders, "applied-globally")
			},
		})
	})

	t.Run("Non-platform external hosts do not receive Authorization header", func(t *testing.T) {
		var externalAuthHeader string
		externalSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			externalAuthHeader = r.Header.Get("Authorization")
			w.Header().Set("ETag", `"ext-etag"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("external-bytes"))
		}))
		defer externalSrv.Close()

		dl := cli.Lowlevel().Downloader()
		require.NotNil(t, dl)

		path, err := dl.Update(ctx, "test-external-asset", externalSrv.URL+"/blob.bin", 0, nil)
		require.NoError(t, err)
		require.NotEmpty(t, path)
		require.Empty(t, externalAuthHeader, "external storage host must not receive Authorization header")
	})
}
