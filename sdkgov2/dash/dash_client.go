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

// Client executes analytical SQL queries (DashFunc) against local SQLite bundles.
type Client struct {
	dbProvider DBProvider
}

// NewClient creates an initialized Dash client.
func NewClient(opts Options) *Client {
	return &Client{
		dbProvider: opts.DBProvider,
	}
}

// Execute runs a strictly-typed DashFunc query against the resolved SQLite bundle and hydrates its result.
func (c *Client) Execute(ctx context.Context, fn DashFunc) error {
	if c.dbProvider == nil {
		return fmt.Errorf("dash: DBProvider is not configured")
	}

	db, err := c.dbProvider.GetDB(ctx, fn.Dataset(), fn.Table(), fn.Partitions())
	if err != nil {
		return fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}

	rawBytes, err := sqliteExec(ctx, db, fn.DashName(), fn.Params())
	if err != nil {
		return err
	}

	if err := fn.SetResult(rawBytes); err != nil {
		return err
	}

	return nil
}

// PocExecute executes an sdkfuncz.Func analytical query directly, panicking if it is not
// an analytical query (TypClientQuery), resolving its SQLite bundle, executing the named query,
// and populating fn.Resp.Output.
func (c *Client) PocExecute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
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

	if c.dbProvider == nil {
		return 500, fmt.Errorf("dash: DBProvider is not configured")
	}

	db, err := c.dbProvider.GetDB(ctx, dataset.String(), table, partitions)
	if err != nil {
		return 500, fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}

	rawRet, err := sqliteExec(ctx, db, dashName, params)
	if err != nil {
		return 500, err
	}

	if len(rawRet) == 0 {
		return 200, nil
	}

	if _, err := jsonz.Parse(rawRet, fn.SdkFuncDataRefs().Output); err != nil {
		return 500, fmt.Errorf("dash: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}
