package dash

import (
	"context"
	"database/sql"
	"fmt"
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
