package ingest

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Options configures the Ingest client.
type Options struct {
	Apis   *sdkspecz.SdkApis
	Client *httpzclient.Client
}

// Client coordinates presigned URL acquisition and multi-stream parallel uploads.
type Client struct {
	apis   *sdkspecz.SdkApis
	client *httpzclient.Client
}

// New creates a new Ingest Client.
func New(ctx context.Context, opts Options) *Client {
	client := opts.Client
	if client == nil {
		client = httpzclient.New(ctx, httpzclient.Options{})
	}
	return &Client{
		apis:   opts.Apis,
		client: client,
	}
}

// Client returns the underlying httpzclient instance.
func (c *Client) Client() *httpzclient.Client {
	return c.client
}

// Execute runs an ingest workflow function through the lake upload pipeline.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	switch f := fn.(type) {
	case *ingestzupload.Func:
		return c.executeUpload(ctx, f)
	default:
		return 400, fmt.Errorf("ingest: unsupported sdkfunc type %T (id %q)", fn, fn.SdkFuncSpec().Id)
	}
}
