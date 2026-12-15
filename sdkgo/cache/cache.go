package cache

import (
	"context"
	"fmt"
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
)

// Options configures the Cache management client.
type Options struct {
	Downloader *downloader.Downloader
}

// Client manages SDK caches including the local SQLite bundle store.
type Client struct {
	downloader *downloader.Downloader
}

// New creates an initialized Cache management client.
func New(opts Options) *Client {
	return &Client{
		downloader: opts.Downloader,
	}
}

// Wipe unconditionally removes all cached assets and SQLite bundles across all datasets
// from the local filesystem cache store.
func (c *Client) Wipe(ctx context.Context) error {
	if c.downloader == nil {
		return nil
	}
	if err := c.downloader.Wipe(ctx); err != nil {
		return fmt.Errorf("cache: failed to wipe cache store: %w", err)
	}
	return nil
}

// BaseUrl returns the cache root URL, or nil if downloader is not configured.
func (c *Client) BaseUrl() *urlz.Url {
	if c.downloader == nil || c.downloader.Fs() == nil {
		return nil
	}
	return c.downloader.Fs().BaseUrl()
}

// Path returns the local filesystem path of the cache store if file-based.
func (c *Client) Path() string {
	u := c.BaseUrl()
	if u != nil && u.Scheme == "file" && u.Path != nil {
		return filepath.Clean(u.Path.String())
	}
	return ""
}
