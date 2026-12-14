package ingest

import (
	"context"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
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
