package client

import (
	"context"
	"net/http"
	"time"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/sdkgo/config"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Option configures optional parameters for the Client.
type Option func(*options)

type options struct {
	config          config.Config
	tokenProvider   TokenProvider
	tokenStore      tokens.Store
	tokens          *tokens.Manager
	dashDBProvider  dash.DBProvider
	inferDBProvider infer.DBProvider
	inferPredictor  infer.ModelPredictor
	inferEventSink  infer.EventSink
	downloader      *downloader.Downloader
	ingestClient    *ingest.Client
	httpOptions     httpzclient.Options
	httpzClient     *httpzclient.Client
	httpFilters     []httpzclient.Filter
}

func defaultOptions() options {
	return options{
		config: config.Default(),
	}
}

// WithDownloader configures the SQLite bundle cache downloader for Dash and Infer.
func WithDownloader(dl *downloader.Downloader) Option {
	return func(o *options) {
		o.downloader = dl
	}
}

// WithIngestClient wires a custom Ingest client into the Client.
func WithIngestClient(cli *ingest.Client) Option {
	return func(o *options) {
		o.ingestClient = cli
	}
}

// WithDashDBProvider configures the SQLite bundle resolver for the analytical Dash service.
func WithDashDBProvider(provider dash.DBProvider) Option {
	return func(o *options) {
		o.dashDBProvider = provider
	}
}

// WithInferDBProvider configures the SQLite bundle resolver for the recommendation Infer service.
func WithInferDBProvider(provider infer.DBProvider) Option {
	return func(o *options) {
		o.inferDBProvider = provider
	}
}

// WithInferPredictor configures the ML model prediction engine for the Infer service.
func WithInferPredictor(predictor infer.ModelPredictor) Option {
	return func(o *options) {
		o.inferPredictor = predictor
	}
}

// WithInferEventSink configures the telemetry event sink for the Infer service.
func WithInferEventSink(sink infer.EventSink) Option {
	return func(o *options) {
		o.inferEventSink = sink
	}
}

// WithTokens wires a pre-configured tokens.Manager into the Client.
func WithTokens(tokensMgr *tokens.Manager) Option {
	return func(o *options) {
		o.tokens = tokensMgr
		if o.tokenProvider == nil {
			o.tokenProvider = tokensMgr
		}
	}
}

// WithTokenStore configures the token persistence store for the Client.
func WithTokenStore(store tokens.Store) Option {
	return func(o *options) {
		o.tokenStore = store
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

// WithHttpzClient sets an existing httpzclient.Client for HTTP communication.
func WithHttpzClient(client *httpzclient.Client) Option {
	return func(o *options) {
		o.httpzClient = client
	}
}

// WithHttpFilter appends a custom request middleware filter across all client services.
func WithHttpFilter(filter httpzclient.Filter) Option {
	return func(o *options) {
		o.httpFilters = append(o.httpFilters, filter)
	}
}
