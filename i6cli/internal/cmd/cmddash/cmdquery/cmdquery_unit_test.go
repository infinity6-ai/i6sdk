package cmdquery_test

import (
	"bytes"
	"database/sql"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash/cmdquery"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestSqliteDb(t *testing.T, dir string) string {
	t.Helper()
	dbPath := filepath.Join(dir, "bundle.bin")
	db, err := sql.Open("sqlite", dbPath)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)

	_, err = db.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		(
			'product-relevance-fashion-dash-funnel', 
			'SELECT json_object(
				"results", json_object(
					"rows", json_array(
						json_object("event_type", "view", "from_rec", "true", "qt_events", "100"),
						json_object("event_type", "cart", "from_rec", "false", "qt_events", "25")
					)
				)
			) AS ret'
		),
		(
			'custom-summary',
			'SELECT json_object("total_revenue", "5000", "currency", "USD") AS ret'
		)
	`)
	require.NoError(t, err)
	return dbPath
}

func TestUnitDashQuery(t *testing.T) {
	t.Run("Executes named query and renders tabular output", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := createTestSqliteDb(t, tmpDir)

		storageSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, dbPath)
		}))
		defer storageSrv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "dash-test-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdquery.New(ctx)
		cmd.PersistentFlags().StringP("profile", "p", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"funnel",
			"-p", profile,
			"--partitions", "store_id=1",
			"--sqlite-url", storageSrv.URL,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "EVENT TYPE")
		require.Contains(t, out, "QT EVENTS")
		require.Contains(t, out, "view")
		require.Contains(t, out, "100")
		require.Contains(t, out, "cart")
		require.Contains(t, out, "25")
	})

	t.Run("Executes named query with property-value format for non-row objects", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := createTestSqliteDb(t, tmpDir)

		storageSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, dbPath)
		}))
		defer storageSrv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "dash-test-prop-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdquery.New(ctx)
		cmd.PersistentFlags().StringP("profile", "p", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"custom-summary",
			"-p", profile,
			"--partitions", "store_id=1",
			"--sqlite-url", storageSrv.URL,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "TOTAL REVENUE")
		require.Contains(t, out, "5000")
		require.Contains(t, out, "CURRENCY")
		require.Contains(t, out, "USD")
	})

	t.Run("Executes without partitions", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := createTestSqliteDb(t, tmpDir)

		storageSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, dbPath)
		}))
		defer storageSrv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "dash-nopart-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdquery.New(ctx)
		cmd.PersistentFlags().StringP("profile", "p", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"custom-summary",
			"-p", profile,
			"--sqlite-url", storageSrv.URL,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)
		
		out := outBuf.String()
		require.Contains(t, out, "TOTAL REVENUE")
	})
}
