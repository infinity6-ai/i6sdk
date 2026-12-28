package dash

import (
	"database/sql"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestUnitDashSqliteExec(t *testing.T) {
	ctx := t.Context()

	pool, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)
	defer pool.Close()
	db, err := pool.Conn(ctx)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.ExecContext(ctx, `CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)`)
	require.NoError(t, err)

	_, err = db.ExecContext(ctx, `INSERT INTO namedqueries (name, query) VALUES 
		('test_query', 'SELECT json_object("echo", json(?)) AS ret'),
		('no_ret_col', 'SELECT 1 AS something_else'),
		('null_ret', 'SELECT NULL AS ret')
	`)
	require.NoError(t, err)

	type testScenario struct {
		dashName string
		params   any
		wantRaw  []byte
		wantErr  string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got, err := sqliteExec(ctx, db, s.dashName, s.params)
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

	t.Run("Executes valid named query and extracts ret JSON", func(t *testing.T) {
		check(t, testScenario{
			dashName: "test_query",
			params:   map[string]any{"hello": "world"},
			wantRaw:  []byte(`{"echo": {"hello": "world"}}`),
		})
	})

	t.Run("Empty parameters defaults to empty object", func(t *testing.T) {
		check(t, testScenario{
			dashName: "test_query",
			params:   nil,
			wantRaw:  []byte(`{"echo": {}}`),
		})
	})

	t.Run("Fails if query not found", func(t *testing.T) {
		check(t, testScenario{
			dashName: "unknown",
			wantErr:  "not found in sqlite bundle",
		})
	})

	t.Run("Fails if no ret column is present", func(t *testing.T) {
		check(t, testScenario{
			dashName: "no_ret_col",
			wantErr:  "returned no 'ret' column",
		})
	})

	t.Run("Returns nil for null ret column", func(t *testing.T) {
		check(t, testScenario{
			dashName: "null_ret",
			wantRaw:  nil,
		})
	})
}
