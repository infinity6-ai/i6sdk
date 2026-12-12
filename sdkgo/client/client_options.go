package client

import (
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
)

// Option configures optional Sdk initialization parameters.
type Option func(*SdkOptions)

// SdkOptions holds optional parameters for Sdk initialization.
type SdkOptions struct {
	TokenStore  tokenstore.Store
	HttpOptions httpzclient.Options
}

// WithTokenStore overrides the default in-memory token store with a custom store.
func WithTokenStore(store tokenstore.Store) Option {
	return func(o *SdkOptions) {
		o.TokenStore = store
	}
}

// WithHttpOptions overrides default HTTP transport settings.
func WithHttpOptions(httpOpts httpzclient.Options) Option {
	return func(o *SdkOptions) {
		o.HttpOptions = httpOpts
	}
}
