package ingest_test

import (
	"bytes"
	"compress/gzip"
	"context"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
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
	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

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
					require.Equal(t, "jsonlgz", gApi.Req.Payload.Format)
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

		mu.Lock()
		require.Len(t, receivedData, 3)
		decompress := func(b []byte) string {
			gr, err := gzip.NewReader(bytes.NewReader(b))
			require.NoError(t, err)
			out, err := io.ReadAll(gr)
			require.NoError(t, err)
			return string(out)
		}
		require.Equal(t, "stream 1 content", decompress(receivedData["/upload-0"]))
		require.Equal(t, "stream 2 content larger", decompress(receivedData["/upload-1"]))
		require.Equal(t, "stream 3 final", decompress(receivedData["/upload-2"]))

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

	t.Run("Validation errors on missing fields", func(t *testing.T) {
		client := ingest.New(ctx, ingest.Options{})

		_, err := client.Upload(ctx, ingest.UploadOptions{
			Dataset: "",
			Table:   "catalog",
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{ingest.FromString("content")},
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "dataset is required")

		_, err = client.Upload(ctx, ingest.UploadOptions{
			Dataset: "ds",
			Table:   "",
			Format:  ingest.FormatJsonl,
			Streams: []ingest.StreamItem{ingest.FromString("content")},
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "table is required")

		_, err = client.Upload(ctx, ingest.UploadOptions{
			Dataset: "ds",
			Table:   "tb",
			Format:  ingest.FormatJsonl,
			Streams: nil,
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "streams cannot be empty")
	})
}

func TestUnitIngestUploadHeaders(t *testing.T) {
	ctx := context.Background()

	setupMockClient := func(t *testing.T, onPut func(path string, h http.Header, body []byte)) (*ingest.Client, *httptest.Server) {
		t.Helper()
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			b, err := io.ReadAll(r.Body)
			require.NoError(t, err)
			onPut(r.URL.Path, r.Header.Clone(), b)
			w.WriteHeader(http.StatusOK)
		}))

		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					require.Equal(t, "jsonlgz", gApi.Req.Payload.Format)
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

	t.Run("FormatJsonl compresses in flight and sets Content-Type without Content-Encoding", func(t *testing.T) {
		var mu sync.Mutex
		receivedHeaders := make(map[string]http.Header)
		receivedBodies := make(map[string][]byte)

		client, ts := setupMockClient(t, func(path string, h http.Header, body []byte) {
			mu.Lock()
			receivedHeaders[path] = h
			receivedBodies[path] = body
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
		require.Empty(t, receivedHeaders["/put-0"].Get("Content-Type"))
		require.Empty(t, receivedHeaders["/put-0"].Get("Content-Encoding"))
		require.Empty(t, receivedHeaders["/put-1"].Get("Content-Type"))
		require.Empty(t, receivedHeaders["/put-1"].Get("Content-Encoding"))

		// Verify body was compressed in flight with gzip
		gr0, err := gzip.NewReader(bytes.NewReader(receivedBodies["/put-0"]))
		require.NoError(t, err)
		decompressed0, err := io.ReadAll(gr0)
		require.NoError(t, err)
		require.Equal(t, "line 1\n", string(decompressed0))

		gr1, err := gzip.NewReader(bytes.NewReader(receivedBodies["/put-1"]))
		require.NoError(t, err)
		decompressed1, err := io.ReadAll(gr1)
		require.NoError(t, err)
		require.Equal(t, "line 2\n", string(decompressed1))
	})

	t.Run("FormatJsonlGzip passes pre-gzipped bytes as-is without Content-Type or Content-Encoding", func(t *testing.T) {
		var mu sync.Mutex
		receivedHeaders := make(map[string]http.Header)
		receivedBodies := make(map[string][]byte)

		client, ts := setupMockClient(t, func(path string, h http.Header, body []byte) {
			mu.Lock()
			receivedHeaders[path] = h
			receivedBodies[path] = body
			mu.Unlock()
		})
		defer ts.Close()

		var gzBuf bytes.Buffer
		gw := gzip.NewWriter(&gzBuf)
		_, err := gw.Write([]byte("already gzipped data\n"))
		require.NoError(t, err)
		require.NoError(t, gw.Close())
		preGzipped := gzBuf.Bytes()

		res, err := client.Upload(ctx, ingest.UploadOptions{
			Dataset: "fashion-dataset",
			Table:   "catalog",
			Format:  ingest.FormatJsonlGzip,
			Streams: []ingest.StreamItem{ingest.FromBytes(preGzipped)},
			Workers: 1,
		})

		require.NoError(t, err)
		require.Equal(t, 1, res.Count)

		mu.Lock()
		defer mu.Unlock()
		require.Empty(t, receivedHeaders["/put-0"].Get("Content-Type"))
		require.Empty(t, receivedHeaders["/put-0"].Get("Content-Encoding"))
		require.Equal(t, preGzipped, receivedBodies["/put-0"])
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

func TestUnitIngestExecuteUpload(t *testing.T) {
	ctx := context.Background()

	t.Run("Executes upload workflow with records", func(t *testing.T) {
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					require.Equal(t, "jsonlgz", gApi.Req.Payload.Format)
					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("batch-rec-123"),
							Uploads:  []string{"https://storage.example.com/put-rec"},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		hzClient := httpzclient.New(ctx, httpzclient.Options{
			GetClient: func(_ context.Context) *http.Client {
				return &http.Client{
					Transport: roundTripperFunc(func(req *http.Request) (*http.Response, error) {
						return &http.Response{
							StatusCode: http.StatusOK,
							Body:       io.NopCloser(bytes.NewReader(nil)),
						}, nil
					}),
				}
			},
		})

		client := ingest.New(ctx, ingest.Options{
			Apis:   apis,
			Client: hzClient,
		})

		fn := &ingestzupload.Func{
			Req: &ingestzupload.Req{
				Input: &ingestzupload.ReqInput{
					Dataset: lakedsz.MustParse("dataset-rec"),
					Table:   laketbnamez.MustParse("records"),
					Records: []any{map[string]any{"id": "1", "val": "abc"}},
				},
			},
		}

		status, err := client.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Equal(t, "batch-rec-123", fn.Resp.Output.BatchId)
		require.Equal(t, "ok", fn.Resp.Output.Status)
	})
}

type roundTripperFunc func(req *http.Request) (*http.Response, error)

func (f roundTripperFunc) RoundTrip(req *http.Request) (*http.Response, error) {
	return f(req)
}
