package cmdgetsqlite_test

import (
	"bytes"
	"database/sql"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdstatecache/cmdgetsqlite"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestSqliteDb(t *testing.T, dir string) string {
	t.Helper()
	dbPath := filepath.Join(dir, "statecache.db")
	db, err := sql.Open("sqlite", dbPath)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec("CREATE TABLE state_items (id INTEGER PRIMARY KEY, sku TEXT, count INTEGER);")
	require.NoError(t, err)

	_, err = db.Exec("INSERT INTO state_items (sku, count) VALUES ('sku-abc', 10), ('sku-xyz', 25);")
	require.NoError(t, err)

	return dbPath
}

func TestUnitCmdGetSqlite(t *testing.T) {
	tmpDir := t.TempDir()
	dbPath := createTestSqliteDb(t, tmpDir)

	var receivedPath string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		receivedPath = r.URL.String()
		w.Header().Set("ETag", `"sc-etag-cli-1"`)
		http.ServeFile(w, r, dbPath)
	}))
	defer srv.Close()

	t.Run("Validates required flags", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		cmd := cmdgetsqlite.New(ctx)
		cmd.SetArgs([]string{"--store-id", "1"})
		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "name is required")

		cmd = cmdgetsqlite.New(ctx)
		cmd.SetArgs([]string{"--name", "test"})
		err = cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "store-id is required")
	})

	t.Run("Downloads statecache SQLite database and renders file info", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "sc-profile-info"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdgetsqlite.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"--profile", profile,
			"--name", "myobj",
			"--store-id", "123",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "DATASET")
		require.Contains(t, out, "ds-test")
		require.Contains(t, out, "myobj")
		require.Contains(t, out, "123")
		require.Contains(t, receivedPath, "/api/statecache/dataset/ds-test/statecache/myobj/sqlite?store_id=123")
	})

	t.Run("Copies downloaded file to --output destination", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "sc-profile-output"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		targetOutput := filepath.Join(tmpDir, "exported.sqlite")

		cmd := cmdgetsqlite.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"--profile", profile,
			"--name", "myobj",
			"--store-id", "123",
			"--output", targetOutput,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		// Verify output file exists and is valid sqlite
		stat, err := os.Stat(targetOutput)
		require.NoError(t, err)
		require.Greater(t, stat.Size(), int64(0))

		db, err := sql.Open("sqlite", targetOutput)
		require.NoError(t, err)
		defer db.Close()

		var count int
		err = db.QueryRow("SELECT COUNT(*) FROM state_items").Scan(&count)
		require.NoError(t, err)
		require.Equal(t, 2, count)
	})

	t.Run("Executes --query and renders tabular query result", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "sc-profile-query"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdgetsqlite.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"--profile", profile,
			"--name", "myobj",
			"--store-id", "123",
			"--query", "SELECT sku, count FROM state_items ORDER BY id ASC",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "SKU")
		require.Contains(t, out, "COUNT")
		require.Contains(t, out, "sku-abc")
		require.Contains(t, out, "10")
		require.Contains(t, out, "sku-xyz")
		require.Contains(t, out, "25")
	})
}
