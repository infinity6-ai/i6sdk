package dash_test

import (
	"database/sql"
	"path/filepath"
	"testing"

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
			'relevance-fashion-dash-funnel', 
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
			'custom-dash',
			'SELECT json_object("summary", "total 50", "count", json_extract(?1, "$.limit")) AS ret'
		)
	`)
	require.NoError(t, err)
	return dbPath
}
