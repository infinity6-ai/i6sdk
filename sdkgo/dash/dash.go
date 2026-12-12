package dash

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Options configures the Dash client runner.
type Options struct {
	Apis       *sdkspecz.SdkApis
	Downloader *fszcache.Downloader
}

// Client executes dashboard analytical queries on pre-aggregated SQLite bundles.
type Client struct {
	apis       *sdkspecz.SdkApis
	downloader *fszcache.Downloader
}

// New constructs a new Dash Client.
func New(opts Options) *Client {
	return &Client{
		apis:       opts.Apis,
		downloader: opts.Downloader,
	}
}

// Downloader returns the underlying Downloader instance.
func (c *Client) Downloader() *fszcache.Downloader {
	return c.downloader
}

// Execute runs an analytical sdkfuncz.Func workflow function through the Dash SQLite execution pipeline.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	if q, ok := fn.(*dashzquery.Func); ok {
		return c.executeQuery(ctx, q)
	}
	return c.executeGeneric(ctx, fn)
}
