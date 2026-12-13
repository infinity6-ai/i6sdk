package dash

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgov2/dash/internal/dashnav"
	_ "modernc.org/sqlite"
)

// DBProvider resolves and opens a SQLite database connection for a specific dashboard partition.
type DBProvider interface {
	GetDB(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error)
}

// DBProviderFunc is an adapter to allow the use of ordinary functions as DB providers.
type DBProviderFunc func(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error)

func (f DBProviderFunc) GetDB(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
	return f(ctx, dataset, table, partitions)
}

// Options configures the analytical Dashboard client.
type Options struct {
	DBProvider DBProvider
}

// Client executes analytical SQL queries against local SQLite bundles.
type Client struct {
	dbProvider DBProvider
}

// NewClient creates an initialized Dash client.
func NewClient(opts Options) *Client {
	return &Client{
		dbProvider: opts.DBProvider,
	}
}

// RunOptions configures the execution of a named SQLite analytical query.
type RunOptions struct {
	// Dataset specifies the data lake dataset identifier (e.g. "orders", "demo_fashion").
	Dataset string
	// Table specifies the analytical dashboard table or bundle name (defaults to "dash").
	Table string
	// DashName specifies the named query identifier in SQLite namedqueries table.
	DashName string
	// Partitions provides key-value partition filters to resolve the SQLite bundle.
	Partitions map[string]string
	// Params provides dynamic parameter values bound to the SQL query.
	Params any
}

// Run executes a named analytical query directly against the resolved SQLite bundle and returns raw JSON bytes.
func (c *Client) Run(ctx context.Context, opts RunOptions) ([]byte, error) {
	if c.dbProvider == nil {
		return nil, fmt.Errorf("dash: DBProvider is not configured")
	}

	table := opts.Table
	if table == "" {
		table = "dash"
	}

	db, err := c.dbProvider.GetDB(ctx, opts.Dataset, table, opts.Partitions)
	if err != nil {
		return nil, fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}

	rawBytes, err := sqliteExec(ctx, db, opts.DashName, opts.Params)
	if err != nil {
		return nil, err
	}

	return rawBytes, nil
}

// Execute executes an sdkfuncz.Func analytical query directly, panicking if it is not
// an analytical query (TypClientQuery), resolving its SQLite bundle, executing the named query,
// and populating fn.Resp.Output.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	if fn == nil {
		panic("dash: fn cannot be nil")
	}

	spec := fn.SdkFuncSpec()
	if spec.Typ != sdkfuncz.TypClientQuery {
		panic(fmt.Sprintf("dash: expected SdkFuncSpec.Typ to be %q, got %q", sdkfuncz.TypClientQuery, spec.Typ))
	}

	refs := fn.SdkFuncDataRefs()

	// 1. Extract dataset using dashnav
	dataset := dashnav.GetDataset(refs)

	// 2. Resolve dash query name and table
	dashName := dashnav.GetDashName(spec)
	table := dashnav.GetTable(spec)

	// 3. Extract partitions and parameters
	partitions := dashnav.GetPartitions(refs)
	params := dashnav.GetParams(refs)

	rawRet, err := c.Run(ctx, RunOptions{
		Dataset:    dataset.String(),
		Table:      table,
		DashName:   dashName,
		Partitions: partitions,
		Params:     params,
	})
	if err != nil {
		return 500, err
	}

	if len(rawRet) == 0 {
		return 200, nil
	}

	if _, err := jsonz.Parse(rawRet, refs.Output); err != nil {
		return 500, fmt.Errorf("dash: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}
