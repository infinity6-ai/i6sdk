package dash

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash/internal/dashnav"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	_ "modernc.org/sqlite"
)

// DBProvider resolves and opens a SQLite database connection for a specific dashboard partition.
type DBProvider interface {
	OpenDB(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error)
}

// DBProviderFunc is an adapter to allow the use of ordinary functions as DB providers.
type DBProviderFunc func(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error)

func (f DBProviderFunc) OpenDB(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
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

// Query executes a named SQLite analytical query against the local SQLite bundle.
func (c *Client) Query(ctx context.Context, opts RunOptions) ([]byte, error) {
	return c.Run(ctx, opts)
}

// Run executes a named analytical query directly against the resolved SQLite bundle and returns raw JSON bytes.
func (c *Client) Run(ctx context.Context, opts RunOptions) ([]byte, error) {
	if c.dbProvider == nil {
		return nil, fmt.Errorf("dash: DBProvider is not configured")
	}
	if opts.Dataset == "" {
		return nil, fmt.Errorf("dash: dataset is required")
	}

	table := opts.Table
	partitions := opts.Partitions
	if partitions == nil {
		partitions = make(map[string]string)
	} else {
		pCopy := make(map[string]string, len(partitions))
		for k, v := range partitions {
			pCopy[k] = v
		}
		partitions = pCopy
	}

	if opts.DashName != "" {
		for _, fn := range sdkspecz.AllDashFuncs() {
			spec := fn.DashSpec()
			if spec.Id == opts.DashName {
				if table == "" {
					table = spec.Table
				}
				if partitions["version"] == "" && spec.Version != "" {
					partitions["version"] = spec.Version
				}
				break
			}
		}
	}

	if table == "" {
		return nil, fmt.Errorf("dash: table is required")
	}

	pool, err := c.dbProvider.OpenDB(ctx, opts.Dataset, table, partitions)
	if err != nil {
		return nil, fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}
	defer pool.Close()
	// db is the one connection of this call: the query starts and ends on it.
	db, err := pool.Conn(ctx)
	if err != nil {
		return nil, fmt.Errorf("dash: failed to open sqlite connection: %w", err)
	}
	defer db.Close()

	rawBytes, err := sqliteExec(ctx, db, opts.DashName, opts.Params)
	if err != nil {
		return nil, err
	}

	return rawBytes, nil
}

// Execute executes a strongly-typed DashFunc analytical query directly,
// resolving its SQLite bundle, executing the named query, and populating fn's Output.
func (c *Client) Execute(ctx context.Context, fn dashfuncz.DashFunc) (int, error) {
	if fn == nil {
		panic("dash: fn cannot be nil")
	}

	spec := fn.DashSpec()
	refs := fn.DashDataRefs()

	// 1. Extract dataset using dashnav
	dataset := dashnav.GetDataset(refs)

	// 2. Resolve dash query name and table
	dashName := dashnav.GetDashName(spec)
	table := dashnav.GetTable(spec)

	// 3. Extract partitions and parameters
	partitions := dashnav.GetPartitions(refs)
	if partitions == nil {
		partitions = make(map[string]string)
	}
	if partitions["version"] == "" && spec.Version != "" {
		partitions["version"] = spec.Version
	}
	params := dashnav.GetParams(refs)

	queryPayload := map[string]any{
		"dataset":    dataset.String(),
		"partitions": partitions,
		"params":     params,
	}

	rawRet, err := c.Run(ctx, RunOptions{
		Dataset:    dataset.String(),
		Table:      table,
		DashName:   dashName,
		Partitions: partitions,
		Params:     queryPayload,
	})
	if err != nil {
		return 500, err
	}

	if len(rawRet) == 0 {
		return 200, nil
	}

	toParse := rawRet
	var checkMap map[string]any
	if err := json.Unmarshal(rawRet, &checkMap); err == nil {
		if _, hasResults := checkMap["results"]; !hasResults {
			if _, hasRows := checkMap["rows"]; hasRows {
				toParse = []byte(`{"results":` + string(rawRet) + `}`)
			}
		}
	}

	if _, err := jsonz.Parse(toParse, refs.Output); err != nil {
		return 500, fmt.Errorf("dash: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}
