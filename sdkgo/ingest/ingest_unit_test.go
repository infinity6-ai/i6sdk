package ingest_test

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/ingestztoken"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitStreamItemFactories(t *testing.T) {
	t.Run("FromBytes creates stream with correct size", func(t *testing.T) {
		data := []byte("hello stream")
		item := ingest.FromBytes(data)
		require.Equal(t, int64(len(data)), item.Size)

		content, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, data, content)
	})

	t.Run("FromString creates stream with string content", func(t *testing.T) {
		str := "string payload"
		item := ingest.FromString(str)
		require.Equal(t, int64(len(str)), item.Size)

		content, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, []byte(str), content)
	})

	t.Run("FromReader wraps reader", func(t *testing.T) {
		buf := bytes.NewBufferString("buffered data")
		item := ingest.FromReader(buf, int64(buf.Len()))
		require.Equal(t, int64(13), item.Size)

		content, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, "buffered data", string(content))
	})

	t.Run("FromFile loads file with size", func(t *testing.T) {
		tmpDir, err := os.MkdirTemp("", "ingest-file-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		filePath := filepath.Join(tmpDir, "test.csv")
		fileContent := "id,name\n1,alpha\n2,beta\n"
		err = os.WriteFile(filePath, []byte(fileContent), 0644)
		require.NoError(t, err)

		item, err := ingest.FromFile(filePath)
		require.NoError(t, err)
		require.Equal(t, int64(len(fileContent)), item.Size)

		readBytes, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, fileContent, string(readBytes))
	})
}

func TestUnitIngestGetUrl(t *testing.T) {
	ctx := context.Background()

	t.Run("Requests signed URLs from ingest service", func(t *testing.T) {
		var called bool
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					called = true
					require.Equal(t, lakedsz.MustParse("my-dataset"), gApi.Req.Params.Dataset)
					require.Equal(t, laketbnamez.MustParse("events"), gApi.Req.Payload.Table)
					require.Equal(t, 2, gApi.Req.Payload.Amount)
					require.Equal(t, "2026-11", gApi.Req.Payload.Partitions["month"])

					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("ingest-token-123"),
							Uploads: []string{
								"https://storage.example.com/put-1",
								"https://storage.example.com/put-2",
							},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		client := ingest.New(ctx, ingest.Options{Apis: apis})
		res, err := client.GetUrl(ctx, "my-dataset", "events", map[string]string{"month": "2026-11"}, 2)
		require.NoError(t, err)
		require.True(t, called)
		require.Equal(t, "ingest-token-123", res.IngestId)
		require.Equal(t, "https://storage.example.com/put-1", res.Url)
		require.Len(t, res.Urls, 2)
	})

	t.Run("Validation errors on missing fields", func(t *testing.T) {
		client := ingest.New(ctx, ingest.Options{})
		_, err := client.GetUrl(ctx, "", "events", nil, 1)
		require.Error(t, err)
		require.Contains(t, err.Error(), "dataset is required")

		_, err = client.GetUrl(ctx, "my-dataset", "", nil, 1)
		require.Error(t, err)
		require.Contains(t, err.Error(), "table is required")
	})
}

func TestUnitIngestUpload(t *testing.T) {
	ctx := context.Background()

	t.Run("Uploads multiple streams in parallel with progress tracking", func(t *testing.T) {
		var mu sync.Mutex
		receivedData := make(map[string][]byte)

		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			body, err := io.ReadAll(r.Body)
			if err != nil {
				w.WriteHeader(http.StatusInternalServerError)
				return
			}
			mu.Lock()
			receivedData[r.URL.Path] = body
			mu.Unlock()

			w.WriteHeader(http.StatusOK)
		}))
		defer ts.Close()

		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					count := gApi.Req.Payload.Amount
					urls := make([]string, count)
					for i := 0; i < count; i++ {
						urls[i] = fmt.Sprintf("%s/upload-%d", ts.URL, i)
					}
					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("ingest-456"),
							Uploads:  urls,
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		hzClient := httpzclient.New(ctx, httpzclient.Options{
			GetClient: func(_ context.Context) *http.Client {
				return ts.Client()
			},
		})
		client := ingest.New(ctx, ingest.Options{
			Apis:   apis,
			Client: hzClient,
		})

		stream1 := ingest.FromString("stream 1 content")
		stream2 := ingest.FromString("stream 2 content larger")
		stream3 := ingest.FromString("stream 3 final")

		totalExpectedBytes := stream1.Size + stream2.Size + stream3.Size

		var progressCalls int32
		var lastProgress ingest.UploadProgress

		res, err := client.Upload(ctx, ingest.UploadOptions{
			Dataset: "fashion-dataset",
			Table:   "catalog",
			Partitions: map[string]string{
				"category": "shoes",
			},
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{stream1, stream2, stream3},
			OnProgress: func(p ingest.UploadProgress) {
				atomic.AddInt32(&progressCalls, 1)
				mu.Lock()
				lastProgress = p
				mu.Unlock()
			},
			Workers: 3,
		})

		require.NoError(t, err)
		require.Equal(t, "ingest-456", res.IngestId)
		require.Equal(t, 3, res.Count)

		// Verify data arrived at mock server
		mu.Lock()
		require.Len(t, receivedData, 3)
		require.Equal(t, []byte("stream 1 content"), receivedData["/upload-0"])
		require.Equal(t, []byte("stream 2 content larger"), receivedData["/upload-1"])
		require.Equal(t, []byte("stream 3 final"), receivedData["/upload-2"])

		require.Greater(t, atomic.LoadInt32(&progressCalls), int32(0))
		require.Equal(t, totalExpectedBytes, lastProgress.Total)
		require.Equal(t, totalExpectedBytes, lastProgress.Loaded)
		require.Equal(t, 100.0, lastProgress.Percent)
		require.Equal(t, 3, lastProgress.CompletedStreams)
		mu.Unlock()
	})

	t.Run("Upload supports context cancellation", func(t *testing.T) {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			time.Sleep(100 * time.Millisecond) // slow server
			w.WriteHeader(http.StatusOK)
		}))
		defer ts.Close()

		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("ingest-cancel"),
							Uploads:  []string{ts.URL + "/cancel-stream"},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		hzClient := httpzclient.New(ctx, httpzclient.Options{
			GetClient: func(_ context.Context) *http.Client {
				return ts.Client()
			},
		})
		client := ingest.New(ctx, ingest.Options{
			Apis:   apis,
			Client: hzClient,
		})

		cancelCtx, cancel := context.WithCancel(ctx)
		// Cancel immediately after starting
		go func() {
			time.Sleep(10 * time.Millisecond)
			cancel()
		}()

		largePayload := make([]byte, 1024*1024)
		_, err := client.Upload(cancelCtx, ingest.UploadOptions{
			Dataset: "fashion-dataset",
			Table:   "catalog",
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{ingest.FromBytes(largePayload)},
		})

		require.Error(t, err)
	})

	t.Run("Server error on PUT returns actionable error", func(t *testing.T) {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(http.StatusInternalServerError)
		}))
		defer ts.Close()

		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("ingest-err"),
							Uploads:  []string{ts.URL + "/upload-err"},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		hzClient := httpzclient.New(ctx, httpzclient.Options{
			GetClient: func(_ context.Context) *http.Client {
				return ts.Client()
			},
		})
		client := ingest.New(ctx, ingest.Options{
			Apis:   apis,
			Client: hzClient,
		})

		_, err := client.Upload(ctx, ingest.UploadOptions{
			Dataset: "fashion-dataset",
			Table:   "catalog",
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{ingest.FromString("content")},
		})

		require.Error(t, err)
		require.Contains(t, err.Error(), "HTTP 500")
	})
}

func TestUnitFormatValidation(t *testing.T) {
	type testScenario struct {
		format      ingest.Format
		contentType string
		encoding    string
		shouldPanic bool
		panicMsg    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.shouldPanic {
			require.PanicsWithValue(t, s.panicMsg, func() {
				s.format.Check()
			})
			require.PanicsWithValue(t, s.panicMsg, func() {
				_ = s.format.ContentType()
			})
			require.PanicsWithValue(t, s.panicMsg, func() {
				_ = s.format.ContentEncoding()
			})
			return
		}

		require.NotPanics(t, func() {
			s.format.Check()
		})
		require.Equal(t, s.contentType, s.format.ContentType())
		require.Equal(t, s.encoding, s.format.ContentEncoding())
	}

	t.Run("Empty format panics because format is required", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format(""),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format ""`,
		})
	})

	t.Run("FormatJsonl has application/x-ndjson and no encoding", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.FormatJsonl,
			contentType: "application/x-ndjson",
			encoding:    "",
		})
	})

	t.Run("FormatJsonlGzip has application/x-ndjson and gzip encoding", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.FormatJsonlGzip,
			contentType: "application/x-ndjson",
			encoding:    "gzip",
		})
	})

	t.Run("Unknown format panics on Check ContentType ContentEncoding", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format("unknown-format"),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format "unknown-format"`,
		})
	})
}

func TestUnitFormatUploadHeaders(t *testing.T) {
	ctx := context.Background()

	setupMockClient := func(t *testing.T, onPut func(path string, h http.Header)) (*ingest.Client, *httptest.Server) {
		t.Helper()
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			onPut(r.URL.Path, r.Header.Clone())
			w.WriteHeader(http.StatusOK)
		}))

		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					count := gApi.Req.Payload.Amount
					urls := make([]string, count)
					for i := 0; i < count; i++ {
						urls[i] = fmt.Sprintf("%s/put-%d", ts.URL, i)
					}
					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("ingest-format-test"),
							Uploads:  urls,
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		hzClient := httpzclient.New(ctx, httpzclient.Options{
			GetClient: func(_ context.Context) *http.Client {
				return ts.Client()
			},
		})
		client := ingest.New(ctx, ingest.Options{
			Apis:   apis,
			Client: hzClient,
		})
		return client, ts
	}

	t.Run("FormatJsonl sets Content-Type application/x-ndjson without Content-Encoding", func(t *testing.T) {
		var mu sync.Mutex
		receivedHeaders := make(map[string]http.Header)

		client, ts := setupMockClient(t, func(path string, h http.Header) {
			mu.Lock()
			receivedHeaders[path] = h
			mu.Unlock()
		})
		defer ts.Close()

		res, err := client.Upload(ctx, ingest.UploadOptions{
			Dataset: "fashion-dataset",
			Table:   "catalog",
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{ingest.FromString("line 1\n"), ingest.FromString("line 2\n")},
			Workers: 2,
		})

		require.NoError(t, err)
		require.Equal(t, 2, res.Count)

		mu.Lock()
		defer mu.Unlock()
		require.Equal(t, "application/x-ndjson", receivedHeaders["/put-0"].Get("Content-Type"))
		require.Empty(t, receivedHeaders["/put-0"].Get("Content-Encoding"))
		require.Equal(t, "application/x-ndjson", receivedHeaders["/put-1"].Get("Content-Type"))
		require.Empty(t, receivedHeaders["/put-1"].Get("Content-Encoding"))
	})

	t.Run("FormatJsonlGzip sets Content-Type application/x-ndjson with Content-Encoding gzip", func(t *testing.T) {
		var mu sync.Mutex
		receivedHeaders := make(map[string]http.Header)

		client, ts := setupMockClient(t, func(path string, h http.Header) {
			mu.Lock()
			receivedHeaders[path] = h
			mu.Unlock()
		})
		defer ts.Close()

		res, err := client.Upload(ctx, ingest.UploadOptions{
			Dataset: "fashion-dataset",
			Table:   "catalog",
			Format:  ingest.FormatJsonlGzip,
			Streams: []ingest.StreamItem{ingest.FromString("gzip stream")},
			Workers: 1,
		})

		require.NoError(t, err)
		require.Equal(t, 1, res.Count)

		mu.Lock()
		defer mu.Unlock()
		require.Equal(t, "application/x-ndjson", receivedHeaders["/put-0"].Get("Content-Type"))
		require.Equal(t, "gzip", receivedHeaders["/put-0"].Get("Content-Encoding"))
	})

	t.Run("Upload panics if format is not specified", func(t *testing.T) {
		client := ingest.New(ctx, ingest.Options{})
		require.PanicsWithValue(t, `ingest: unknown format ""`, func() {
			_, _ = client.Upload(ctx, ingest.UploadOptions{
				Dataset: "ds",
				Table:   "tb",
				Streams: []ingest.StreamItem{ingest.FromString("data")},
			})
		})
	})

	t.Run("Upload panics if UploadOptions has unknown format", func(t *testing.T) {
		client := ingest.New(ctx, ingest.Options{})
		require.PanicsWithValue(t, `ingest: unknown format "bad-opt-format"`, func() {
			_, _ = client.Upload(ctx, ingest.UploadOptions{
				Dataset: "ds",
				Table:   "tb",
				Format:  ingest.Format("bad-opt-format"),
				Streams: []ingest.StreamItem{ingest.FromString("data")},
			})
		})
	})
}
