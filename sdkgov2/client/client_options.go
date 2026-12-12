package client

import (
	"context"
	"net/http"
	"time"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/sdkgov2/config"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Option configures optional parameters for the Client.
type Option func(*options)

type options struct {
	config        config.Config
	tokenProvider TokenProvider
	httpOptions   httpzclient.Options
}

func defaultOptions() options {
	return options{
		config: config.Default(),
	}
}

// WithToken sets a static bearer token for authorization.
func WithToken(token string) Option {
	return func(o *options) {
		o.config.Token = token
		o.tokenProvider = StaticToken(token)
	}
}

// WithTokenProvider sets a custom TokenProvider interface for authorization.
func WithTokenProvider(provider TokenProvider) Option {
	return func(o *options) {
		o.tokenProvider = provider
	}
}

// WithConfig sets the complete runtime Config.
func WithConfig(cfg config.Config) Option {
	return func(o *options) {
		o.config = cfg
		if cfg.Token != "" && o.tokenProvider == nil {
			o.tokenProvider = StaticToken(cfg.Token)
		}
	}
}

// WithSpecConfig loads configuration from an sdkspecz.SdkConfig struct.
func WithSpecConfig(spec sdkspecz.SdkConfig) Option {
	return func(o *options) {
		cfg := config.FromSpec(spec)
		o.config = cfg
		if cfg.Token != "" && o.tokenProvider == nil {
			o.tokenProvider = StaticToken(cfg.Token)
		}
	}
}

// WithEnvironment switches endpoint presets to the target Environment.
func WithEnvironment(env config.Environment) Option {
	return func(o *options) {
		o.config.Environment = env
		switch env {
		case config.EnvStaging:
			o.config.Urls = config.StagingUrls
		case config.EnvSandbox:
			o.config.Urls = config.SandboxUrls
		case config.EnvLocal:
			o.config.Urls = config.LocalUrls
		default:
			o.config.Urls = config.ProductionUrls
		}
	}
}

// WithUrls overrides individual backend service URLs.
func WithUrls(urls config.Urls) Option {
	return func(o *options) {
		if urls.Decsuite != "" {
			o.config.Urls.Decsuite = urls.Decsuite
		}
		if urls.Tfinfer != "" {
			o.config.Urls.Tfinfer = urls.Tfinfer
		}
		if urls.Userz != "" {
			o.config.Urls.Userz = urls.Userz
		}
	}
}

// WithTimeout sets a custom request timeout duration.
func WithTimeout(timeout time.Duration) Option {
	return func(o *options) {
		o.config.Timeout = timeout
	}
}

// WithHttpOptions overrides low-level HTTP transport and client options.
func WithHttpOptions(opts httpzclient.Options) Option {
	return func(o *options) {
		o.httpOptions = opts
	}
}

// WithHttpClient sets an existing net/http Client for the transport.
func WithHttpClient(httpClient *http.Client) Option {
	return func(o *options) {
		o.httpOptions.GetClient = func(_ context.Context) *http.Client {
			return httpClient
		}
	}
}
