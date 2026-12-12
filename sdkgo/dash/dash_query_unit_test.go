package dash_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/stretchr/testify/require"
)

func TestUnitDashQueryRawAndInto(t *testing.T) {
	ctx := context.Background()
	tmpDir, err := os.MkdirTemp("", "i6-dash-test-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	dbPath := createTestSqliteDb(t, tmpDir)
	dbBytes, err := os.ReadFile(dbPath)
	require.NoError(t, err)

	// Local HTTP server serving the bundle.bin
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", `"etag-db-1"`)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(dbBytes)
	}))
	defer ts.Close()

	cacheBaseUrl := urlz.MustParse("file://" + filepath.Join(tmpDir, "cache"))
	fsStore, err := fszcache.NewFs(cacheBaseUrl)
	require.NoError(t, err)
	downloader := fszcache.NewDownloader(fsStore)

	client := dash.New(dash.Options{
		Downloader: downloader,
	})

	t.Run("QueryRaw executes named query and returns JSON bytes", func(t *testing.T) {
		raw, err := client.QueryRaw(ctx, dash.QueryOptions{
			DashName:  "custom-dash",
			SqliteUrl: ts.URL,
			Params: map[string]any{
				"limit": 50,
			},
		})
		require.NoError(t, err)
		require.Contains(t, string(raw), `"summary":"total 50"`)
		require.Contains(t, string(raw), `"count":50`)
	})

	t.Run("QueryInto unmarshals result into typed struct", func(t *testing.T) {
		type CustomOutput struct {
			Summary string `json:"summary"`
			Count   int    `json:"count"`
		}

		var out CustomOutput
		err := client.QueryInto(ctx, &out, dash.QueryOptions{
			DashName:  "custom-dash",
			SqliteUrl: ts.URL,
			Params: map[string]any{
				"limit": 50,
			},
		})
		require.NoError(t, err)
		require.Equal(t, "total 50", out.Summary)
		require.Equal(t, 50, out.Count)
	})
}
