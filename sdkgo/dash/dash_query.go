package dash

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/sqlitez"
)

// QueryOptions holds execution options for analytical SQLite dash queries.
type QueryOptions struct {
	// Dataset is the target dataset name.
	Dataset string `json:"dataset"`
	// DashName identifies the named SQL query within the dashboard table.
	DashName string `json:"dash_name"`
	// Table is the analytical dashboard table name or path.
	Table string `json:"table,omitempty"`
	// Partitions filters the query to specific key-value partition values.
	Partitions map[string]string `json:"partitions,omitempty"`
	// Params provides optional query parameter values.
	Params any `json:"params,omitempty"`
	// SqliteUrl provides an optional direct download/local URL for the SQLite database.
	SqliteUrl string `json:"sqlite_url,omitempty"`
}

// Update downloads or updates the SQLite database bundle for a dashboard query and returns the local file path.
func (c *Client) Update(ctx context.Context, opts QueryOptions) (string, error) {
	if c.downloader == nil {
		return "", fmt.Errorf("dash: downloader not configured")
	}

	key := opts.DashName
	if key == "" {
		key = opts.Table
	}
	pkey := PartitionsKey(opts.Partitions)
	cacheName := fmt.Sprintf("%s-%s-sqlite", key, pkey)

	sqliteUrl, err := c.ResolveSqliteUrl(ctx, opts)
	if err != nil {
		return "", err
	}

	sqlitePath, err := c.downloader.Update(ctx, cacheName, sqliteUrl, 300.0)
	if err != nil {
		return "", fmt.Errorf("dash: failed to download/update sqlite bundle: %w", err)
	}

	return sqlitePath, nil
}

// QueryRaw downloads the SQLite database bundle, executes the named query, and returns the raw JSON bytes of the 'ret' column.
func (c *Client) QueryRaw(ctx context.Context, opts QueryOptions) ([]byte, error) {
	if opts.DashName == "" {
		return nil, fmt.Errorf("dash: dash_name is required")
	}

	sqlitePath, err := c.Update(ctx, opts)
	if err != nil {
		return nil, err
	}

	conn, err := sqlitez.Open(sqlitePath)
	if err != nil {
		return nil, fmt.Errorf("dash: failed to open sqlite connection at %s: %w", sqlitePath, err)
	}
	defer conn.Close()

	var queryParams []any
	if opts.Params != nil {
		queryParams = append(queryParams, opts.Params)
	} else {
		queryParams = append(queryParams, map[string]any{})
	}

	return conn.NamedJsonQuery(ctx, opts.DashName, queryParams...)
}

// Query executes a named SQLite analytical query and returns raw unmarshaled JSON rows.
func (c *Client) Query(ctx context.Context, opts QueryOptions) (map[string]any, error) {
	var out map[string]any
	if err := c.QueryInto(ctx, &out, opts); err != nil {
		return nil, err
	}
	return out, nil
}

// QueryInto executes QueryRaw and unmarshals the JSON result directly into target.
func (c *Client) QueryInto(ctx context.Context, target any, opts QueryOptions) error {
	raw, err := c.QueryRaw(ctx, opts)
	if err != nil {
		return err
	}
	if len(raw) == 0 {
		return nil
	}
	if err := json.Unmarshal(raw, target); err != nil {
		return fmt.Errorf("dash: failed to unmarshal query result for %s: %w", opts.DashName, err)
	}
	return nil
}

func (c *Client) executeQuery(ctx context.Context, q *dashzquery.Func) (int, error) {
	if q.Req == nil || q.Req.Input == nil {
		return 400, fmt.Errorf("dash: query input is required")
	}
	var partitions map[string]string
	if q.Req.Partitions != nil {
		partitions = q.Req.Partitions.Partitions
	}
	opts := QueryOptions{
		Dataset:    q.Req.Input.Dataset.Get(),
		DashName:   q.Req.Input.DashName,
		Partitions: partitions,
		Params:     q.Req.Input.Params,
	}
	rawRet, err := c.QueryRaw(ctx, opts)
	if err != nil {
		return 500, err
	}
	var rows []any
	if len(rawRet) > 0 {
		if err := json.Unmarshal(rawRet, &rows); err != nil {
			var single any
			_ = json.Unmarshal(rawRet, &single)
			rows = []any{single}
		}
	}
	q.Resp = &dashzquery.Resp{
		Output: &dashzquery.RespOutput{
			Rows: rows,
		},
	}
	return 200, nil
}
