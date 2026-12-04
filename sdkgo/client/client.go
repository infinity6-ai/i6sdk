package client

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/gox/routez/apiclientz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/infinity6-ai/i6sdk/sdkgo/auth"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

type authSkipKey struct{}

func isAuthBypassPath(path string) bool {
	clean := strings.Trim(path, "/")
	return clean == "api/userz/token/check" ||
		clean == "api/userz/auth/google" ||
		clean == "api/userz/auth/signin/password" ||
		clean == "api/userz/auth/signup/password" ||
		clean == "api/userz/auth/password/reset" ||
		clean == "api/userz/auth/device/code" ||
		clean == "api/userz/auth/device/token" ||
		clean == "api/userz/auth/exchange" ||
		clean == "api/userz/refresh-user" ||
		clean == "api/userz/refresh-dataset" ||
		clean == "api/userz/conf/settings.json"
}

func extractDatasetFromPath(path string) string {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	for i, p := range parts {
		if p == "dataset" && i+1 < len(parts) {
			return parts[i+1]
		}
	}
	return ""
}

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

// Sdk is the root client container organizing all Infinity6 capabilities into functional groups.
type Sdk struct {
	config     sdkspecz.SdkConfig
	tokenStore tokenstore.Store
	tokens     *tokens.Manager
	dash       *dash.Client
	infer      *infer.Client
	ingest     *ingest.Client
	apis       *sdkspecz.SdkApis
	funcs      *sdkspecz.SdkFuncs
	relevance  *sdkspecz.RelevanceFuncs
	auth       *auth.Client

	cacheUrl     *urlz.Url
	memoryCache  bool
	initialToken string

	decsuiteUrl *urlz.Url
	tfinferUrl  *urlz.Url
	userzUrl    *urlz.Url

	decsuiteClient *httpzclient.Client
	tfinferClient  *httpzclient.Client
	userzClient    *httpzclient.Client
	ingestClient   *httpzclient.Client
}

// New constructs a new Sdk root client configured with sdkspecz.SdkConfig and optional overrides.
func New(ctx context.Context, cfg sdkspecz.SdkConfig, options ...Option) (*Sdk, error) {
	var opts SdkOptions
	for _, o := range options {
		o(&opts)
	}

	sdk := &Sdk{
		config:       cfg,
		initialToken: cfg.Token,
	}

	// 1. Resolve URLs from SdkConfig presets
	decUrlStr := cfg.Urls.Decsuite
	if decUrlStr == "" {
		decUrlStr = sdkspecz.DefaultUrls.Decsuite
	}
	decUrl, err := urlz.Parse(decUrlStr)
	if err != nil {
		return nil, fmt.Errorf("failed to parse decsuite url %q: %w", decUrlStr, err)
	}
	sdk.decsuiteUrl = decUrl

	tfUrlStr := cfg.Urls.Tfinfer
	if tfUrlStr == "" {
		tfUrlStr = sdkspecz.DefaultUrls.Tfinfer
	}
	tfUrl, err := urlz.Parse(tfUrlStr)
	if err != nil {
		return nil, fmt.Errorf("failed to parse tfinfer url %q: %w", tfUrlStr, err)
	}
	sdk.tfinferUrl = tfUrl

	userUrlStr := cfg.Urls.Userz
	if userUrlStr == "" {
		userUrlStr = sdkspecz.DefaultUrls.Userz
	}
	userUrl, err := urlz.Parse(userUrlStr)
	if err != nil {
		return nil, fmt.Errorf("failed to parse userz url %q: %w", userUrlStr, err)
	}
	sdk.userzUrl = userUrl

	// 2. Auth filter for bearer token injection
	authFilter := func(ctx context.Context, req *httpzrequest.Req, next httpzclient.Handler) (*httpzclient.Resp, error) {
		var pathStr string
		if req.Path != nil {
			pathStr = req.Path.String()
		} else if req.Url != nil && req.Url.Path != nil {
			pathStr = req.Url.Path.String()
		}

		if ctx.Value(authSkipKey{}) != true && !isAuthBypassPath(pathStr) && req.Headers.Get("Authorization") == "" {
			var tokenToInject string

			if ds := extractDatasetFromPath(pathStr); ds != "" && sdk.tokens != nil {
				dsTok, err := sdk.tokens.GetValidDatasetAccessToken(ctx, ds)
				if err == nil && dsTok != "" {
					tokenToInject = dsTok
				} else if sdk.initialToken != "" {
					tokenToInject = sdk.initialToken
				} else if err != nil {
					if ut, _ := sdk.tokens.GetUserToken(ctx); ut != nil && ut.UserAccessToken != "" {
						return nil, fmt.Errorf("failed to obtain dataset access token for %q: %w", ds, err)
					}
				}
			}

			if tokenToInject == "" && sdk.tokens != nil {
				if usrTok, err := sdk.tokens.GetValidAccessToken(ctx); err == nil && usrTok != "" {
					tokenToInject = usrTok
				}
			}

			if tokenToInject == "" && sdk.initialToken != "" {
				tokenToInject = sdk.initialToken
			}

			if tokenToInject != "" {
				req.Headers.Set("Authorization", "Bearer "+tokenToInject)
			}
		}
		return next(ctx, req)
	}

	// 3. Initialize httpzclient instances with BaseUrl and auth filter
	decOpts := opts.HttpOptions
	decOpts.BaseUrl = decUrl
	sdk.decsuiteClient = httpzclient.New(ctx, decOpts)
	sdk.decsuiteClient.AddFilter(authFilter)

	tfOpts := opts.HttpOptions
	tfOpts.BaseUrl = tfUrl
	sdk.tfinferClient = httpzclient.New(ctx, tfOpts)
	sdk.tfinferClient.AddFilter(authFilter)

	userOpts := opts.HttpOptions
	userOpts.BaseUrl = userUrl
	sdk.userzClient = httpzclient.New(ctx, userOpts)
	sdk.userzClient.AddFilter(authFilter)

	// 4. Resolve cache settings
	if cfg.MemoryCache {
		sdk.memoryCache = true
	} else if cfg.CacheUrl != "" {
		u, err := urlz.Parse(cfg.CacheUrl)
		if err != nil {
			return nil, fmt.Errorf("failed to parse cache_url %q: %w", cfg.CacheUrl, err)
		}
		sdk.cacheUrl = u
	} else {
		defUrl, err := fszcache.DefaultBaseUrl()
		if err != nil {
			return nil, fmt.Errorf("failed to resolve default cache url: %w", err)
		}
		sdk.cacheUrl = defUrl
	}

	// 5. Token store
	if opts.TokenStore != nil {
		sdk.tokenStore = opts.TokenStore
	} else {
		sdk.tokenStore = tokenstore.NewMemory()
	}

	// 6. Initialize SdkApis with apiclientz invoker dispatching by service path
	sdk.apis = sdkspecz.NewApis(func(ctx context.Context, api apiz.Api) (int, error) {
		spec := api.ApiSpec()
		targetClient := sdk.ClientForPath(spec.Path)
		if spec.Desc != nil {
			if desc := spec.Desc(); desc != nil && desc.Labels != nil && desc.Labels[speclabeltokentype.Key] == speclabeltokentype.None {
				ctx = context.WithValue(ctx, authSkipKey{}, true)
			}
		}
		return apiclientz.Do(ctx, targetClient, api)
	})

	// 7. Token manager
	sdk.tokens = tokens.New(tokens.ManagerOptions{
		Store:        sdk.tokenStore,
		Apis:         sdk.apis,
		UserzBaseUrl: sdk.userzUrl,
		InitialToken: sdk.initialToken,
	})

	// 8. Dash, Infer, and Ingest engine clients
	fsStore, err := fszcache.NewFs(sdk.cacheUrl)
	if err != nil {
		return nil, fmt.Errorf("failed to initialize fszcache store: %w", err)
	}
	downloader := fszcache.NewDownloader(fsStore)
	sdk.dash = dash.New(dash.Options{
		Apis:       sdk.apis,
		Downloader: downloader,
	})
	sdk.infer = infer.New(infer.Options{
		Apis:       sdk.apis,
		Downloader: downloader,
	})
	sdk.ingestClient = httpzclient.New(ctx, opts.HttpOptions)
	sdk.ingest = ingest.New(ctx, ingest.Options{
		Apis:   sdk.apis,
		Client: httpzclient.New(ctx, httpzclient.Options{}),
	})
	sdk.auth = auth.New(auth.Options{
		Tokens:       sdk.tokens,
		Apis:         sdk.apis,
		App:          cfg.App,
		UserzBaseUrl: sdk.userzUrl,
	})

	// 9. Wire product workflow groups directly onto Sdk
	funcs := sdkspecz.NewFuncs(func(ctx context.Context, fn sdkfuncz.Func) (int, error) {
		spec := fn.SdkFuncSpec()
		switch spec.Typ {
		case sdkfuncz.TypClientQuery:
			return sdk.dash.Execute(ctx, fn)
		case sdkfuncz.TypClientInfer:
			return sdk.infer.Execute(ctx, fn)
		case sdkfuncz.TypClientIngest:
			return sdk.ingest.Execute(ctx, fn)
		case sdkfuncz.TypClientTokens:
			return sdk.tokens.Execute(ctx, fn)
		case sdkfuncz.TypClientAuth:
			return sdk.auth.Execute(ctx, fn)
		default:
			return 501, fmt.Errorf("sdkfunc typ %q not yet implemented", spec.Typ)
		}
	})
	sdk.funcs = funcs
	sdk.relevance = funcs.Relevance()

	return sdk, nil
}

// Funcs returns the SdkFuncs container holding all product workflow function groups.
func (s *Sdk) Funcs() *sdkspecz.SdkFuncs {
	return s.funcs
}

// BaseUrl returns the default Decsuite base URL.
func (s *Sdk) BaseUrl() *urlz.Url {
	return s.decsuiteUrl
}

// DecsuiteClient returns the httpzclient for the Decsuite service.
func (s *Sdk) DecsuiteClient() *httpzclient.Client {
	return s.decsuiteClient
}

// TfinferClient returns the httpzclient for the TensorFlow Inference service.
func (s *Sdk) TfinferClient() *httpzclient.Client {
	return s.tfinferClient
}

// UserzClient returns the httpzclient for the Userz service.
func (s *Sdk) UserzClient() *httpzclient.Client {
	return s.userzClient
}

// IngestClient returns the httpzclient for stream uploads.
func (s *Sdk) IngestClient() *httpzclient.Client {
	return s.ingestClient
}

// CacheUrl returns the configured fsz cache URL.
func (s *Sdk) CacheUrl() *urlz.Url {
	return s.cacheUrl
}

// IsMemoryCache returns true if in-memory cache is active.
func (s *Sdk) IsMemoryCache() bool {
	return s.memoryCache
}

// InitialToken returns the initial token provided to the client.
func (s *Sdk) InitialToken() string {
	return s.initialToken
}

// IngestToken inspects a token string, automatically determines its type,
// stores it in the token store following mutual exclusivity rules, and returns metadata.
func (s *Sdk) IngestToken(ctx context.Context, tokenStr string, options ...tokens.IngestOptions) (*tokens.IngestResult, error) {
	return s.tokens.IngestToken(ctx, tokenStr, options...)
}

// RegisterToken inspects a token string, automatically determines its type,
// stores it in the token store following mutual exclusivity rules, and returns metadata.
func (s *Sdk) RegisterToken(ctx context.Context, tokenStr string, options ...tokens.IngestOptions) (*tokens.IngestResult, error) {
	return s.tokens.Register(ctx, tokenStr, options...)
}

// Infer returns the ML model inference capability group.
func (s *Sdk) Infer() *infer.Client {
	return s.infer
}

// Dash returns the SQLite dashboard analytics capability group.
func (s *Sdk) Dash() *dash.Client {
	return s.dash
}

// Ingest returns the streaming ingestion capability group.
func (s *Sdk) Ingest() *ingest.Client {
	return s.ingest
}

// Auth returns the human user authentication client for login, signup, and profile retrieval.
func (s *Sdk) Auth() *auth.Client {
	return s.auth
}

// Tokens returns the authentication and token management capability group.
func (s *Sdk) Tokens() *tokens.Manager {
	return s.tokens
}

// Relevance returns the Relevance product workflow group (fashion recommendations, analytics).
func (s *Sdk) Relevance() *sdkspecz.RelevanceFuncs {
	return s.relevance
}

// Apis returns the raw HTTP API endpoint catalog escape hatch.
func (s *Sdk) Apis() *sdkspecz.SdkApis {
	return s.apis
}

// Config returns the resolved SdkConfig.
func (s *Sdk) Config() sdkspecz.SdkConfig {
	return s.config
}

// TokenStore returns the underlying token persistence store.
func (s *Sdk) TokenStore() tokenstore.Store {
	return s.tokenStore
}

// Sample returns a documentation sample value for an API, Func, or Schema.
func (s *Sdk) Sample(target any) any {
	return sdkspecz.Sample(target)
}

// ClientForPath routes an API path to the appropriate service httpzclient.Client.
func (s *Sdk) ClientForPath(path string) *httpzclient.Client {
	if strings.HasPrefix(path, "/api/userz/") {
		return s.userzClient
	}
	if strings.HasPrefix(path, "/api/model/") {
		return s.tfinferClient
	}
	return s.decsuiteClient
}

// DecsuiteUrl returns the configured DecSuite base URL.
func (s *Sdk) DecsuiteUrl() *urlz.Url {
	return s.decsuiteUrl
}

// TfinferUrl returns the configured TfInfer base URL.
func (s *Sdk) TfinferUrl() *urlz.Url {
	return s.tfinferUrl
}

// UserzUrl returns the configured Userz base URL.
func (s *Sdk) UserzUrl() *urlz.Url {
	return s.userzUrl
}
