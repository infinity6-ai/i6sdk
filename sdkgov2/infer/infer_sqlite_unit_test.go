package infer

import (
	"database/sql"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/stretchr/testify/require"
)

func TestUnitInferSqliteExec(t *testing.T) {
	ctx := t.Context()

	db, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec(`CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)`)
	require.NoError(t, err)

	_, err = db.Exec(`INSERT INTO namedqueries (name, query) VALUES 
		('input_query', 'SELECT json_object("inputs", json(?1)) AS ret'),
		('output_query', 'SELECT json_object("candidates", json(?1), "limit", ?2) AS ret WHERE ?1 IS NOT NULL AND ?2 > 0'),
		('no_ret_col', 'SELECT 1 AS something_else'),
		('null_ret', 'SELECT NULL AS ret')
	`)
	require.NoError(t, err)

	type testScenario struct {
		queryName string
		params    []any
		wantRaw   []byte
		wantErr   string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got, err := sqliteExec(ctx, db, s.queryName, s.params...)
		if s.wantErr != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErr)
			return
		}
		require.NoError(t, err)
		if s.wantRaw == nil {
			require.Nil(t, got)
		} else {
			require.JSONEq(t, string(s.wantRaw), string(got))
		}
	}

	t.Run("Single parameter query for feature tensors", func(t *testing.T) {
		check(t, testScenario{
			queryName: "input_query",
			params:    []any{map[string]any{"skus": []string{"sku_1"}}},
			wantRaw:   []byte(`{"inputs": {"skus": ["sku_1"]}}`),
		})
	})

	t.Run("Multi-parameter positional query with string and integer limit", func(t *testing.T) {
		check(t, testScenario{
			queryName: "output_query",
			params:    []any{`[{"sku_id":"sku_cand_1","score":0.95}]`, 10},
			wantRaw:   []byte(`{"candidates": [{"sku_id":"sku_cand_1","score":0.95}], "limit": 10}`),
		})
	})

	t.Run("Parameter binding with schemaz.Schema pointer", func(t *testing.T) {
		sku := "sku_schema_test"
		schema := &schemaz.Schema{
			Object: func(_ bool) map[string]*schemaz.Schema {
				return map[string]*schemaz.Schema{
					"sku_id": {Field: func() any { return &sku }},
				}
			},
		}

		check(t, testScenario{
			queryName: "input_query",
			params:    []any{schema},
			wantRaw:   []byte(`{"inputs": {"sku_id": "sku_schema_test"}}`),
		})
	})

	t.Run("Nil schema parameter formats to empty object", func(t *testing.T) {
		var schema *schemaz.Schema
		check(t, testScenario{
			queryName: "input_query",
			params:    []any{schema},
			wantRaw:   []byte(`{"inputs": {}}`),
		})
	})

	t.Run("Fails if query not found in bundle", func(t *testing.T) {
		check(t, testScenario{
			queryName: "unknown_query",
			wantErr:   "not found in sqlite bundle",
		})
	})

	t.Run("Fails if no ret column present", func(t *testing.T) {
		check(t, testScenario{
			queryName: "no_ret_col",
			wantErr:   "returned no 'ret' column",
		})
	})

	t.Run("Returns nil for null ret column", func(t *testing.T) {
		check(t, testScenario{
			queryName: "null_ret",
			wantRaw:   nil,
		})
	})
}
