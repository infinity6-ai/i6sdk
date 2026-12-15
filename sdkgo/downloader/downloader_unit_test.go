package downloader_test

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/stretchr/testify/require"
)

func TestUnitDownloader(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()

	rootUrl, err := urlz.Parse("file://" + filepath.Clean(tmpDir))
	require.NoError(t, err)

	fs, err := downloader.NewFs(rootUrl)
	require.NoError(t, err)
	require.NotNil(t, fs)

	t.Run("Downloads remote asset and creates local cached version", func(t *testing.T) {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-123"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("mock-sqlite-content"))
		}))
		defer ts.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)
		path, err := dl.Update(ctx, "test-asset", ts.URL, 0)
		require.NoError(t, err)
		require.NotEmpty(t, path)

		content, err := os.ReadFile(path)
		require.NoError(t, err)
		require.Equal(t, "mock-sqlite-content", string(content))
	})

	t.Run("Revalidation returns cached file on 304 Not Modified", func(t *testing.T) {
		calls := 0
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			calls++
			if r.Header.Get("If-None-Match") == `"etag-123"` {
				w.WriteHeader(http.StatusNotModified)
				return
			}
			w.Header().Set("ETag", `"etag-123"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("cached-data"))
		}))
		defer ts.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)
		path1, err := dl.Update(ctx, "asset-reval", ts.URL, 0)
		require.NoError(t, err)

		path2, err := dl.Update(ctx, "asset-reval", ts.URL, 0)
		require.NoError(t, err)
		require.Equal(t, path1, path2)
		require.Equal(t, 2, calls)
	})

	t.Run("Preload TTL skips network revalidation", func(t *testing.T) {
		calls := 0
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			calls++
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("ttl-data"))
		}))
		defer ts.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)
		_, err = dl.Update(ctx, "asset-ttl", ts.URL, 0)
		require.NoError(t, err)
		require.Equal(t, 1, calls)

		// Second call with high TTL (300 seconds) must bypass network call
		_, err = dl.Update(ctx, "asset-ttl", ts.URL, 300.0)
		require.NoError(t, err)
		require.Equal(t, 1, calls)
	})

	t.Run("Existing version.txt does not collide with version directories", func(t *testing.T) {
		ts1 := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-first"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("first-data"))
		}))
		defer ts1.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		path1, err := dl.Update(ctx, "asset-vcollision", ts1.URL, 0)
		require.NoError(t, err)
		require.NotEmpty(t, path1)

		// Update with new ETag forces Create() to scan directory containing existing version.txt
		ts2 := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-second"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("second-data"))
		}))
		defer ts2.Close()

		path2, err := dl.Update(ctx, "asset-vcollision", ts2.URL, 0)
		require.NoError(t, err)
		require.NotEmpty(t, path2)

		content, err := os.ReadFile(path2)
		require.NoError(t, err)
		require.Equal(t, "second-data", string(content))
	})
}
