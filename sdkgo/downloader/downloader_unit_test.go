package downloader_test

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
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
		path, err := dl.Update(ctx, "test-asset", ts.URL, 0, nil)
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
		path1, err := dl.Update(ctx, "asset-reval", ts.URL, 0, nil)
		require.NoError(t, err)

		path2, err := dl.Update(ctx, "asset-reval", ts.URL, 0, nil)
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
		_, err = dl.Update(ctx, "asset-ttl", ts.URL, 0, nil)
		require.NoError(t, err)
		require.Equal(t, 1, calls)

		// Second call with high TTL (300 seconds) must bypass network call
		_, err = dl.Update(ctx, "asset-ttl", ts.URL, 300.0, nil)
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

		path1, err := dl.Update(ctx, "asset-vcollision", ts1.URL, 0, nil)
		require.NoError(t, err)
		require.NotEmpty(t, path1)

		// Update with new ETag forces Create() to scan directory containing existing version.txt
		ts2 := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-second"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("second-data"))
		}))
		defer ts2.Close()

		path2, err := dl.Update(ctx, "asset-vcollision", ts2.URL, 0, nil)
		require.NoError(t, err)
		require.NotEmpty(t, path2)

		content, err := os.ReadFile(path2)
		require.NoError(t, err)
		require.Equal(t, "second-data", string(content))
	})

	t.Run("Release prunes older version directories, keeping only the released one", func(t *testing.T) {
		ts1 := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-v1"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("version-1"))
		}))
		defer ts1.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		path1, err := dl.Update(ctx, "prune-asset", ts1.URL, 0, nil)
		require.NoError(t, err)
		require.FileExists(t, path1)

		time.Sleep(2 * time.Millisecond)

		ts2 := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-v2"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("version-2"))
		}))
		defer ts2.Close()

		path2, err := dl.Update(ctx, "prune-asset", ts2.URL, 0, nil)
		require.NoError(t, err)
		require.FileExists(t, path2)
		require.NotEqual(t, path1, path2)

		// Older version path must be pruned from disk
		require.NoFileExists(t, path1)
	})

	t.Run("Downloads SQLite bundle and automatically runs bootstrap named query before release", func(t *testing.T) {
		dbPath := filepath.Join(t.TempDir(), "source.db")
		sourceDb, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)
		_, err = sourceDb.Exec(`
			CREATE TABLE items (id INTEGER PRIMARY KEY, val TEXT);
			CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT);
			INSERT INTO namedqueries (name, query) VALUES ('bootstrap', 'CREATE INDEX idx_items_val ON items(val);');
		`)
		require.NoError(t, err)
		require.NoError(t, sourceDb.Close())

		dbBytes, err := os.ReadFile(dbPath)
		require.NoError(t, err)

		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"sqlite-etag-1"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(dbBytes)
		}))
		defer ts.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		downloadedPath, err := dl.Update(ctx, "sqlite-asset", ts.URL, 0, downloader.BootstrapSqlite)
		require.NoError(t, err)
		require.NotEmpty(t, downloadedPath)

		// Verify the released SQLite file already has the index created
		db, err := sql.Open("sqlite", downloadedPath)
		require.NoError(t, err)
		defer db.Close()

		var indexName string
		err = db.QueryRowContext(ctx, "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_items_val'").Scan(&indexName)
		require.NoError(t, err)
		require.Equal(t, "idx_items_val", indexName)
	})

	t.Run("Failing beforeRelease callback aborts release and discards version", func(t *testing.T) {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("ETag", `"etag-fail-hook"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("failing-content"))
		}))
		defer ts.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		failingHook := func(ctx context.Context, p *pathz.Path) error {
			require.NotNil(t, p)
			return fmt.Errorf("intentional hook error")
		}

		_, err = dl.Update(ctx, "failing-hook-asset", ts.URL, 0, failingHook)
		require.Error(t, err)
		require.Contains(t, err.Error(), "intentional hook error")

		// Verify asset was never released
		ref, err := fs.Get(ctx, "failing-hook-asset")
		require.NoError(t, err)
		require.Nil(t, ref)
	})

	t.Run("Passes custom headers in HTTP request", func(t *testing.T) {
		var receivedAuth string
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			receivedAuth = r.Header.Get("Authorization")
			w.Header().Set("ETag", `"etag-headers"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("header-content"))
		}))
		defer ts.Close()

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		path, err := dl.Update(ctx, "header-asset", ts.URL, 0, nil, map[string]string{
			"Authorization": "Bearer test-secret-token",
		})
		require.NoError(t, err)
		require.NotEmpty(t, path)
		require.Equal(t, "Bearer test-secret-token", receivedAuth)
	})

	t.Run("Custom httpzclient.Client with filter intercepts downloads", func(t *testing.T) {
		var interceptedHeader string
		filterCalled := 0

		customFilter := func(reqCtx context.Context, req *httpzrequest.Req, next httpzclient.Handler) (*httpzclient.Resp, error) {
			filterCalled++
			req.Headers.Set("X-Custom-Filter", "applied")
			return next(reqCtx, req)
		}

		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			interceptedHeader = r.Header.Get("X-Custom-Filter")
			w.Header().Set("ETag", `"etag-filter"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("filter-content"))
		}))
		defer ts.Close()

		customClient := httpzclient.New(ctx, httpzclient.Options{})
		customClient.AddFilter(customFilter)

		dl, err := downloader.NewDownloader(fs, customClient)
		require.NoError(t, err)
		require.Equal(t, customClient, dl.Client())

		path, err := dl.Update(ctx, "filter-asset", ts.URL, 0, nil)
		require.NoError(t, err)
		require.NotEmpty(t, path)
		require.Equal(t, 1, filterCalled)
		require.Equal(t, "applied", interceptedHeader)
	})
}
