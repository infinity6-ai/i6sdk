package dash_test

import (
	"context"
	"database/sql"
	"fmt"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignin"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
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

func TestUnitDashClientPocExecute(t *testing.T) {
	ctx := t.Context()

	db, err := sql.Open("sqlite", ":memory:")
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec(`CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)`)
	require.NoError(t, err)

	// Insert named query for relevance-fashion-dash-funnel returning JSON formatted results
	_, err = db.Exec(`INSERT INTO namedqueries (name, query) VALUES (
		'relevance-fashion-dash-funnel', 
		'SELECT json_object("results", json_object("rows", json_array(json_object("event_type", "view", "from_rec", "true", "qt_events", "10")))) AS ret'
	)`)
	require.NoError(t, err)

	provider := dash.DBProviderFunc(func(c context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
		return db, nil
	})

	cli := dash.NewClient(dash.Options{
		DBProvider: provider,
	})

	type testScenario struct {
		dataset string
		storeId string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		fn := &relevancefashiondashfunnel.Func{
			Req: &relevancefashiondashfunnel.Req{
				Input: &relevancefashiondashfunnel.ReqInput{
					Dataset: lakedsz.MustParse(s.dataset),
					Params: &relevancefashiondashfunnel.Params{
						MinYearMonth: "2026-07",
						MaxYearMonth: "2026-11",
					},
				},
				Partitions: &relevancefashiondashfunnel.ReqPartitions{
					StoreId: s.storeId,
				},
			},
		}

		status, err := cli.PocExecute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)

		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Len(t, fn.Resp.Output.Results.Rows, 1)
		row := fn.Resp.Output.Results.Rows[0]
		require.Equal(t, "view", row.EventType)
		require.Equal(t, "true", row.FromRec)
		require.Equal(t, "10", row.QtEvents)
	}

	t.Run("Populates Resp.Output on relevancefashiondashfunnel.Func", func(t *testing.T) {
		check(t, testScenario{
			dataset: "demo-fashion",
			storeId: "store_123",
		})
	})

	t.Run("Directly extracts fields using gox/schemaz/navz", func(t *testing.T) {
		fn := &relevancefashiondashfunnel.Func{
			Req: &relevancefashiondashfunnel.Req{
				Input: &relevancefashiondashfunnel.ReqInput{
					Dataset: lakedsz.MustParse("demo-fashion"),
				},
				Partitions: &relevancefashiondashfunnel.ReqPartitions{
					StoreId: "store_456",
				},
			},
		}

		ds := navz.GetField(fn.SdkFuncDataRefs().Input, "dataset").(fmt.Stringer).String()
		require.Equal(t, "demo-fashion", ds)

		storeId := *navz.GetField(fn.SdkFuncDataRefs().Partitions, "store_id").(*string)
		require.Equal(t, "store_456", storeId)
	})

	t.Run("Panics if non-query func is provided", func(t *testing.T) {
		nonQueryFunc := &authzsignin.Func{}
		require.Panics(t, func() {
			_, _ = cli.PocExecute(ctx, nonQueryFunc)
		})
	})
}
