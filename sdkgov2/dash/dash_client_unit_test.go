package dash_test

import (
	"context"
	"database/sql"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/dash"
	"github.com/stretchr/testify/require"
)

func TestUnitDashClientExecute(t *testing.T) {
	ctx := t.Context()

	db, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec(`CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)`)
	require.NoError(t, err)
	_, err = db.Exec(`INSERT INTO namedqueries (name, query) VALUES ('test-query', 'SELECT json_object("count", 99) AS ret')`)
	require.NoError(t, err)

	provider := dash.DBProviderFunc(func(c context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
		return db, nil
	})

	cli := dash.NewClient(dash.Options{
		DBProvider: provider,
	})

	type MyResult struct {
		Count int `json:"count"`
	}

	t.Run("Executes DashFunc and hydrates result", func(t *testing.T) {
		q := &dash.Query[MyResult]{
			DatasetName: "ds1",
			Name:        "test-query",
		}

		err := cli.Execute(ctx, q)
		require.NoError(t, err)
		require.Equal(t, 99, q.Result.Count)
	})

	t.Run("Returns error if DBProvider is missing", func(t *testing.T) {
		cliNoDB := dash.NewClient(dash.Options{})
		q := &dash.Query[MyResult]{
			Name: "test-query",
		}
		err := cliNoDB.Execute(ctx, q)
		require.Error(t, err)
		require.Contains(t, err.Error(), "DBProvider is not configured")
	})
}
