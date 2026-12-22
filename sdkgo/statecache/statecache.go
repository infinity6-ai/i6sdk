package statecache

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapigetsqlite"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	_ "modernc.org/sqlite"
)

// TokenProvider resolves dataset access tokens for authenticated endpoints.
type TokenProvider interface {
	GetValidDatasetAccessToken(ctx context.Context, dataset string) (string, error)
}

// TokenProviderFunc is an adapter allowing functions to act as TokenProvider.
type TokenProviderFunc func(ctx context.Context, dataset string) (string, error)

func (f TokenProviderFunc) GetValidDatasetAccessToken(ctx context.Context, dataset string) (string, error) {
	return f(ctx, dataset)
}

// Options configures the Statecache management client.
type Options struct {
	Downloader *downloader.Downloader
	Tokens     TokenProvider
	BaseUrl    *urlz.Url
}

// Client manages state cache SQLite database downloading, caching, and querying.
type Client struct {
	downloader *downloader.Downloader
	tokens     TokenProvider
	baseUrl    *urlz.Url
}

// NewClient creates an initialized Statecache client.
func NewClient(opts Options) *Client {
	return &Client{
		downloader: opts.Downloader,
		tokens:     opts.Tokens,
		baseUrl:    opts.BaseUrl,
	}
}

// GetSqliteOptions configures retrieving a state cache SQLite bundle.
type GetSqliteOptions struct {
	// Dataset specifies the data lake dataset identifier.
	Dataset lakedsz.Dataset
	// Name specifies the objective or custom cache name.
	Name statecachename.Name
	// StoreId specifies the store identifier.
	StoreId storeid.StoreId
	// MinPreloadTime in seconds (defaults to 300 if 0 or negative).
	MinPreloadTime float64
}

// Path resolves, downloads/validates via ETag, and returns the local filesystem path to the state cache SQLite bundle.
func (c *Client) Path(ctx context.Context, opts GetSqliteOptions) (string, error) {
	if c.downloader == nil {
		return "", fmt.Errorf("statecache: downloader is not configured")
	}
	if !opts.Dataset.Optional().IsPresent() || opts.Dataset.String() == "" {
		return "", fmt.Errorf("statecache: dataset is required")
	}
	if !opts.Name.Optional().IsPresent() || opts.Name.String() == "" {
		return "", fmt.Errorf("statecache: name is required")
	}
	if !opts.StoreId.Optional().IsPresent() || opts.StoreId.String() == "" {
		return "", fmt.Errorf("statecache: store_id is required")
	}

	cacheName := statecacheapigetsqlite.CacheID(opts.Dataset, opts.StoreId, opts.Name) + "-sqlite"

	preload := opts.MinPreloadTime
	if preload <= 0 {
		preload = 300.0
	}

	if cachedPath, ok := c.downloader.GetFresh(ctx, cacheName, preload); ok {
		return cachedPath, nil
	}

	var token string
	if c.tokens != nil {
		var err error
		token, err = c.tokens.GetValidDatasetAccessToken(ctx, opts.Dataset.String())
		if err != nil {
			return "", fmt.Errorf("statecache: failed to resolve dataset access token for %s: %w", opts.Dataset.String(), err)
		}
	}

	baseUrlStr := ""
	if c.baseUrl != nil {
		baseUrlStr = c.baseUrl.String()
	}
	urlStr := fmt.Sprintf("%s/api/statecache/dataset/%s/statecache/%s/sqlite?store_id=%s",
		baseUrlStr,
		opts.Dataset.String(),
		opts.Name.String(),
		opts.StoreId.String(),
	)

	var headers map[string]string
	if token != "" {
		headers = map[string]string{
			"Authorization": "Bearer " + token,
		}
	}

	filePath, err := c.downloader.Update(ctx, cacheName, urlStr, preload, downloader.BootstrapSqlite, headers)
	if err != nil {
		return "", fmt.Errorf("statecache: failed to download/update sqlite bundle: %w", err)
	}

	return filePath, nil
}

// Open resolves and downloads the state cache SQLite bundle, then opens an active *sql.DB connection to it.
func (c *Client) Open(ctx context.Context, opts GetSqliteOptions) (*sql.DB, error) {
	filePath, err := c.Path(ctx, opts)
	if err != nil {
		return nil, fmt.Errorf("statecache: failed to resolve sqlite path: %w", err)
	}
	db, err := sql.Open("sqlite", filePath)
	if err != nil {
		return nil, fmt.Errorf("statecache: failed to open sqlite database: %w", err)
	}
	return db, nil
}

// GetSqlite resolves, downloads, and opens a SQLite database connection for the requested state cache line.
func (c *Client) GetSqlite(ctx context.Context, opts GetSqliteOptions) (*sql.DB, error) {
	db, err := c.Open(ctx, opts)
	if err != nil {
		return nil, fmt.Errorf("statecache: GetSqlite failed: %w", err)
	}
	return db, nil
}
