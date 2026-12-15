package dash_test

import (
	"context"
	"database/sql"
	"fmt"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/stretchr/testify/require"
)

func TestUnitDashClientRun(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		opts    dash.RunOptions
		want    string
		wantErr string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		
		db, err := sql.Open("sqlite", ":memory:")
		require.NoError(t, err)
		defer db.Close()

		_, err = db.Exec(`CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)`)
		require.NoError(t, err)
		_, err = db.Exec(`INSERT INTO namedqueries (name, query) VALUES ('test-summary', 'SELECT json_object("count", 42) AS ret')`)
		require.NoError(t, err)

		provider := dash.DBProviderFunc(func(c context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
			return db, nil
		})

		cli := dash.NewClient(dash.Options{
			DBProvider: provider,
		})
		
		got, err := cli.Run(ctx, s.opts)
		if s.wantErr != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErr)
			return
		}
		require.NoError(t, err)
		require.JSONEq(t, s.want, string(got))
	}

	t.Run("Executes named query and returns raw json bytes", func(t *testing.T) {
		check(t, testScenario{
			opts: dash.RunOptions{
				Dataset:  "demo-fashion",
				Table:    "dash",
				DashName: "test-summary",
			},
			want: `{"count": 42}`,
		})
	})

	t.Run("Returns error when query is not found in sqlite bundle", func(t *testing.T) {
		check(t, testScenario{
			opts: dash.RunOptions{
				Dataset:  "demo-fashion",
				Table:    "dash",
				DashName: "non-existent-query",
			},
			wantErr: "named query \"non-existent-query\" not found",
		})
	})

	t.Run("Returns error when DBProvider is missing", func(t *testing.T) {
		cliNoDB := dash.NewClient(dash.Options{})
		_, err := cliNoDB.Run(ctx, dash.RunOptions{DashName: "test-summary"})
		require.Error(t, err)
		require.Contains(t, err.Error(), "DBProvider is not configured")
	})
}

func TestUnitDashClientExecute(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		dataset string
		storeId string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		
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

		var dashFn dashfuncz.DashFunc = fn
		status, err := cli.Execute(ctx, dashFn)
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

	t.Run("Populates Resp.Output on modern relevancefashiondashfunnel.Func", func(t *testing.T) {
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

		ds := navz.GetField(fn.DashDataRefs().Input, "dataset").(fmt.Stringer).String()
		require.Equal(t, "demo-fashion", ds)

		storeId := *navz.GetField(fn.DashDataRefs().Partitions, "store_id").(*string)
		require.Equal(t, "store_456", storeId)
	})

	t.Run("Returns error if DBProvider is missing", func(t *testing.T) {
		cliNoDB := dash.NewClient(dash.Options{})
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
		status, err := cliNoDB.Execute(ctx, fn)
		require.Error(t, err)
		require.Equal(t, 500, status)
		require.Contains(t, err.Error(), "DBProvider is not configured")
	})

	t.Run("Panics if nil func is provided", func(t *testing.T) {
		cli := dash.NewClient(dash.Options{})
		require.Panics(t, func() {
			_, _ = cli.Execute(ctx, nil)
		})
	})
}
