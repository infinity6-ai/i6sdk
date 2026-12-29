package statecache_test

import (
	"context"
	"database/sql"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/infinity6-ai/i6sdk/sdkgo/statecache"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestSqliteDb(t *testing.T) []byte {
	t.Helper()
	tmpPath := filepath.Join(t.TempDir(), "test.db")
	db, err := sql.Open("sqlite", tmpPath)
	require.NoError(t, err)
	_, err = db.Exec("CREATE TABLE cache_data (id INTEGER PRIMARY KEY, val TEXT); INSERT INTO cache_data (val) VALUES ('cached_val_1');")
	require.NoError(t, err)
	require.NoError(t, db.Close())

	data, err := os.ReadFile(tmpPath)
	require.NoError(t, err)
	return data
}

func TestUnitStatecacheClient(t *testing.T) {
	ctx := context.Background()
	sqliteBytes := createTestSqliteDb(t)

	t.Run("Validates required fields", func(t *testing.T) {
		rootUrl := urlz.MustParse("file://" + t.TempDir())
		fs, err := downloader.NewFs(rootUrl)
		require.NoError(t, err)
		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		client := statecache.NewClient(statecache.Options{
			Downloader: dl,
		})

		_, err = client.Path(ctx, statecache.GetSqliteOptions{
			Name:    statecachename.MustParse("mycache"),
			StoreId: storeid.MustParse("1"),
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "dataset is required")

		_, err = client.Path(ctx, statecache.GetSqliteOptions{
			Dataset: lakedsz.MustParse("orders"),
			StoreId: storeid.MustParse("1"),
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "name is required")

		_, err = client.Path(ctx, statecache.GetSqliteOptions{
			Dataset: lakedsz.MustParse("orders"),
			Name:    statecachename.MustParse("mycache"),
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "store_id is required")
	})

	t.Run("Downloads and opens sqlite database with auth token", func(t *testing.T) {
		var receivedAuth string
		var receivedPath string

		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			receivedAuth = r.Header.Get("Authorization")
			receivedPath = r.URL.String()
			w.Header().Set("ETag", `"statecache-etag-1"`)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(sqliteBytes)
		}))
		defer ts.Close()

		rootUrl := urlz.MustParse("file://" + t.TempDir())
		fs, err := downloader.NewFs(rootUrl)
		require.NoError(t, err)
		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		serverUrl, err := urlz.Parse(ts.URL)
		require.NoError(t, err)

		tokens := statecache.TokenProviderFunc(func(ctx context.Context, dataset string) (string, error) {
			require.Equal(t, "orders", dataset)
			return "dataset-access-token-123", nil
		})

		client := statecache.NewClient(statecache.Options{
			Downloader: dl,
			Tokens:     tokens,
			BaseUrl:    serverUrl,
		})

		db, err := client.GetSqlite(ctx, statecache.GetSqliteOptions{
			Dataset: lakedsz.MustParse("orders"),
			Name:    statecachename.MustParse("testobj"),
			StoreId: storeid.MustParse("42"),
		})
		require.NoError(t, err)
		defer db.Close()

		require.Equal(t, "Bearer dataset-access-token-123", receivedAuth)
		require.Equal(t, "/api/statecache/dataset/orders/statecache/testobj/sqlite?store_id=42", receivedPath)

		var val string
		err = db.QueryRowContext(ctx, "SELECT val FROM cache_data WHERE id = 1").Scan(&val)
		require.NoError(t, err)
		require.Equal(t, "cached_val_1", val)
	})
}
