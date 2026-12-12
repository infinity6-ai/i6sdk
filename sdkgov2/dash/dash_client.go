package dash

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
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

	rawFn, err := json.Marshal(fn)
	if err != nil {
		return 400, fmt.Errorf("dash: failed to marshal sdkfunc request: %w", err)
	}

	var envelope struct {
		Req struct {
			Input struct {
				Dataset  string `json:"dataset"`
				DashName string `json:"dash_name"`
				Params   any    `json:"params"`
			} `json:"input"`
			Partitions map[string]string `json:"partitions"`
		} `json:"req"`
	}
	if err := json.Unmarshal(rawFn, &envelope); err != nil {
		return 400, fmt.Errorf("dash: failed to parse sdkfunc request envelope: %w", err)
	}

	dashName := spec.Id
	if spec.Id == "dash-query" && envelope.Req.Input.DashName != "" {
		dashName = envelope.Req.Input.DashName
	}

	dataset := envelope.Req.Input.Dataset
	table := spec.Table
	partitions := envelope.Req.Partitions

	if c.dbProvider == nil {
		return 500, fmt.Errorf("dash: DBProvider is not configured")
	}

	db, err := c.dbProvider.GetDB(ctx, dataset, table, partitions)
	if err != nil {
		return 500, fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}

	rawRet, err := sqliteExec(ctx, db, dashName, envelope.Req.Input.Params)
	if err != nil {
		return 500, err
	}

	if len(rawRet) == 0 {
		return 200, nil
	}

	wrapper := map[string]any{
		"resp": map[string]json.RawMessage{
			"output": rawRet,
		},
	}
	wrappedBytes, err := json.Marshal(wrapper)
	if err != nil {
		return 500, fmt.Errorf("dash: failed to marshal response wrapper: %w", err)
	}

	if err := json.Unmarshal(wrappedBytes, fn); err != nil {
		return 500, fmt.Errorf("dash: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}
