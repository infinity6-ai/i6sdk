package infer

import (
	"context"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzmetadata"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// Options configures the Infer client runner.
type Options struct {
	Apis       *sdkspecz.SdkApis
	Downloader *fszcache.Downloader
}

// Client coordinates local candidate generation, remote model prediction, and hydration.
type Client struct {
	apis       *sdkspecz.SdkApis
	downloader *fszcache.Downloader
}

// New creates a new Infer Client.
func New(opts Options) *Client {
	return &Client{
		apis:       opts.Apis,
		downloader: opts.Downloader,
	}
}

// Downloader returns the underlying Downloader.
func (c *Client) Downloader() *fszcache.Downloader {
	return c.downloader
}

// Execute runs an inference workflow function through the 3-step pipeline.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	switch f := fn.(type) {
	case *inferzmetadata.Func:
		return c.executeMetadata(ctx, f)
	case *inferzrun.Func:
		return c.executeRun(ctx, f)
	default:
		return c.executeGeneric(ctx, fn)
	}
}
