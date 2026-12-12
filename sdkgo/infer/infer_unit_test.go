package infer_test

import (
	"database/sql"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestModelSqliteDb(t *testing.T, dir string) string {
	t.Helper()
	dbPath := filepath.Join(dir, "model.bin")
	db, err := sql.Open("sqlite", dbPath)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)

	_, err = db.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		(
			'relevance-fashion-fbt-input',
			'SELECT json_object("tensors", ?1) AS ret'
		),
		(
			'relevance-fashion-fbt-output',
			'SELECT json_object(
				"results", json_array(
					json_object("rating", 0.95, "skus", json_array(json_object("sku_id", "sku-rec-1"))),
					json_object("rating", 0.90, "skus", json_array(json_object("sku_id", "sku-in-cart"))),
					json_object("rating", 0.85, "skus", json_array(json_object("sku_id", "sku-rec-2")))
				)
			) AS ret WHERE ?1 IS NOT NULL AND ?2 > 0'
		)
	`)
	require.NoError(t, err)
	return dbPath
}
