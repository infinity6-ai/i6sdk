package client

import (
	"github.com/infinity6-ai/i6sdk/sdkgo/cache"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/statecache"
)

// LowlevelClient provides access to low-level engines and internal operational primitives.
//
// LOWLEVEL DISCLAIMER:
// Methods and engines under Lowlevel are fully operational and documented,
// but carry NO BACKWARDS COMPATIBILITY GUARANTEES. APIs, query formats,
// partition structures, and engine contracts may change without notice.
type LowlevelClient struct {
	client *Client
}

// Lowlevel returns the low-level engine and utilities namespace.
func (c *Client) Lowlevel() *LowlevelClient {
	return &LowlevelClient{client: c}
}

// Infer returns the recommendation inference client (LOWLEVEL).
func (l *LowlevelClient) Infer() *infer.Client {
	return l.client.infer
}

// Dash returns the analytical SQLite query engine client (LOWLEVEL).
func (l *LowlevelClient) Dash() *dash.Client {
	return l.client.dash
}

// Downloader returns the SQLite bundle cache downloader and versioned store (LOWLEVEL).
func (l *LowlevelClient) Downloader() *downloader.Downloader {
	return l.client.downloader
}

// Cache returns the local cache store management client (LOWLEVEL).
func (l *LowlevelClient) Cache() *cache.Client {
	return l.client.cache
}

// Statecache returns the state cache SQLite bundle client (LOWLEVEL).
func (l *LowlevelClient) Statecache() *statecache.Client {
	return l.client.statecache
}
