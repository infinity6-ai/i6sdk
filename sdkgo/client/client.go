package client

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/url"
	"strings"

	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/gox/routez/apiclientz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiupdate"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkgo/auth"
	"github.com/infinity6-ai/i6sdk/sdkgo/cache"
	"github.com/infinity6-ai/i6sdk/sdkgo/config"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/eventz"
	"github.com/infinity6-ai/i6sdk/sdkgo/statecache"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

var publicAuthPaths = func() map[string]bool {
	m := make(map[string]bool)
	for _, a := range sdkspecz.ApisList() {
		spec := a.ApiSpec()
		if spec.Desc != nil {
			if desc := spec.Desc(); desc != nil && desc.Labels != nil && desc.Labels[speclabeltokentype.Key] == speclabeltokentype.None {
				m[spec.Path] = true
			}
		}
	}
	return m
}()

func isPublicAuthPath(path string) bool {
	return publicAuthPaths[path]
}

// isPlatformHost returns true if the request URL target matches one of the configured platform service URLs.
func isPlatformHost(reqUrl *urlz.Url, cfg config.Urls) bool {
	if reqUrl == nil || reqUrl.Host == "" {
		return true // relative request path dispatched via platform service client
	}
	targetHost := reqUrl.Host
	if reqUrl.Port != "" {
		targetHost += ":" + reqUrl.Port
	}

	matchHost := func(rawUrl string) bool {
		if rawUrl == "" {
			return false
		}
		u, err := urlz.Parse(rawUrl)
		if err != nil || u.Host == "" {
			return false
		}
		host := u.Host
		if u.Port != "" {
			host += ":" + u.Port
		}
		return strings.EqualFold(host, targetHost)
	}

	return matchHost(cfg.Decsuite) || matchHost(cfg.Tfinfer) || matchHost(cfg.Userz)
}

// Client is the primary entrypoint for communicating with Infinity6 backend services.
type Client struct {
	config        config.Config
	tokenProvider TokenProvider
	tokens        *tokens.Manager
	auth          *auth.Client
	dash          *dash.Client
	infer         *infer.Client
	ingest        *ingest.Client
	downloader    *downloader.Downloader
	cache         *cache.Client
	statecache    *statecache.Client

	decsuiteUrl *urlz.Url
	tfinferUrl  *urlz.Url
	userzUrl    *urlz.Url

	decsuiteClient *httpzclient.Client
	tfinferClient  *httpzclient.Client
	userzClient    *httpzclient.Client

	apis *sdkspecz.SdkApis
}

// New creates and initializes a new Client using optional functional Option settings.
func New(ctx context.Context, opts ...Option) (*Client, error) {
	optState := defaultOptions()
	for _, o := range opts {
		o(&optState)
	}

	if err := optState.config.Validate(); err != nil {
		return nil, fmt.Errorf("invalid client configuration: %w", err)
	}

	c := &Client{
		config:        optState.config,
		tokenProvider: optState.tokenProvider,
	}

	decUrl, err := urlz.Parse(optState.config.Urls.Decsuite)
	if err != nil {
		return nil, fmt.Errorf("failed to parse decsuite url %q: %w", optState.config.Urls.Decsuite, err)
	}
	c.decsuiteUrl = decUrl

	tfUrl, err := urlz.Parse(optState.config.Urls.Tfinfer)
	if err != nil {
		return nil, fmt.Errorf("failed to parse tfinfer url %q: %w", optState.config.Urls.Tfinfer, err)
	}
	c.tfinferUrl = tfUrl

	userUrl, err := urlz.Parse(optState.config.Urls.Userz)
	if err != nil {
		return nil, fmt.Errorf("failed to parse userz url %q: %w", optState.config.Urls.Userz, err)
	}
	c.userzUrl = userUrl

	authFilter := func(reqCtx context.Context, req *httpzrequest.Req, next httpzclient.Handler) (*httpzclient.Resp, error) {
		if req.Headers.Get("Authorization") != "" {
			return next(reqCtx, req)
		}

		if !isPlatformHost(req.Url, c.config.Urls) {
			return next(reqCtx, req)
		}

		var pathStr string
		if req.Path != nil {
			pathStr = req.Path.String()
		} else if req.Url != nil && req.Url.Path != nil {
			pathStr = req.Url.Path.String()
		}
		if isPublicAuthPath(pathStr) {
			return next(reqCtx, req)
		}

		var tokenToInject string
		targetDataset := extractDatasetFromPath(pathStr)

		if targetDataset != "" && c.tokens != nil {
			dsTok, err := c.tokens.GetValidDatasetAccessToken(reqCtx, targetDataset)
			if err == nil && dsTok != "" {
				tokenToInject = dsTok
			} else if err != nil {
				// If the store holds an authenticated user session or robot credentials, failing to
				// obtain a dataset token is fatal: Decsuite strictly rejects user JWTs on dataset endpoints
				// with a misleading "dataset mismatch" error. Fail fast with the derivation error.
				hasUserSession := false
				if ut, uErr := c.tokens.GetUserToken(reqCtx); uErr == nil && ut != nil && ut.UserAccessToken != "" {
					hasUserSession = true
				}
				hasRobotKey := false
				if rk, rErr := c.tokens.GetDatasetRefreshToken(reqCtx, targetDataset); rErr == nil && strings.TrimSpace(rk) != "" {
					hasRobotKey = true
				}
				if hasUserSession || hasRobotKey {
					return nil, fmt.Errorf("failed to retrieve dataset authorization token for %q: %w", targetDataset, err)
				}
			}
		}

		if tokenToInject == "" && c.tokenProvider != nil {
			tok, err := c.tokenProvider.Token(reqCtx)
			if err != nil {
				return nil, fmt.Errorf("failed to retrieve authorization token: %w", err)
			}
			tokenToInject = tok
		}

		if tokenToInject != "" {
			req.Headers.Set("Authorization", "Bearer "+tokenToInject)
		}

		return next(reqCtx, req)
	}

	baseHttpOpts := optState.httpOptions
	if optState.httpzClient != nil {
		baseHttpOpts = optState.httpzClient.Options
	}

	decOpts := baseHttpOpts
	decOpts.BaseUrl = decUrl
	c.decsuiteClient = httpzclient.New(ctx, decOpts)
	c.decsuiteClient.AddFilter(authFilter)
	for _, f := range optState.httpFilters {
		c.decsuiteClient.AddFilter(f)
	}

	tfOpts := baseHttpOpts
	tfOpts.BaseUrl = tfUrl
	c.tfinferClient = httpzclient.New(ctx, tfOpts)
	c.tfinferClient.AddFilter(authFilter)
	for _, f := range optState.httpFilters {
		c.tfinferClient.AddFilter(f)
	}

	userOpts := baseHttpOpts
	userOpts.BaseUrl = userUrl
	c.userzClient = httpzclient.New(ctx, userOpts)
	c.userzClient.AddFilter(authFilter)
	for _, f := range optState.httpFilters {
		c.userzClient.AddFilter(f)
	}

	c.apis = sdkspecz.NewApis(func(callCtx context.Context, api apiz.Api) (int, error) {
		return c.Do(callCtx, api)
	})

	if optState.tokens != nil {
		c.tokens = optState.tokens
	} else {
		c.tokens = tokens.NewManager(tokens.Options{
			Store:        optState.tokenStore,
			Apis:         c.apis,
			InitialToken: optState.config.Token,
		})
	}
	if c.tokenProvider == nil {
		c.tokenProvider = c.tokens
	}

	c.auth = auth.NewClient(auth.Options{
		Tokens: c.tokens,
		Apis:   c.apis,
		App:    optState.config.App,
	})

	dl := optState.downloader
	if dl == nil {
		var cacheBaseUrl *urlz.Url
		if optState.config.CacheUrl != "" {
			var parseErr error
			cacheBaseUrl, parseErr = urlz.Parse(optState.config.CacheUrl)
			if parseErr != nil {
				return nil, fmt.Errorf("client: invalid cache url %q: %w", optState.config.CacheUrl, parseErr)
			}
		}
		fs, fsErr := downloader.NewFs(cacheBaseUrl)
		if fsErr != nil {
			return nil, fmt.Errorf("client: failed to initialize cache store: %w", fsErr)
		}

		dlClient := optState.httpzClient
		if dlClient == nil {
			dlOpts := baseHttpOpts
			dlOpts.BaseUrl = nil
			dlClient = httpzclient.New(ctx, dlOpts)
		}
		for _, f := range optState.httpFilters {
			dlClient.AddFilter(f)
		}

		var dlErr error
		dl, dlErr = downloader.NewDownloader(fs, dlClient)
		if dlErr != nil {
			return nil, fmt.Errorf("client: failed to initialize downloader: %w", dlErr)
		}
	}
	c.downloader = dl
	c.cache = cache.New(cache.Options{
		Downloader: dl,
	})
	c.statecache = statecache.NewClient(statecache.Options{
		Downloader: dl,
		Tokens: statecache.TokenProviderFunc(func(ctx context.Context, dataset string) (string, error) {
			if c.tokens != nil {
				dsTok, err := c.tokens.GetValidDatasetAccessToken(ctx, dataset)
				if err == nil && dsTok != "" {
					return dsTok, nil
				}
			}
			if c.tokenProvider != nil {
				tok, err := c.tokenProvider.Token(ctx)
				if err == nil && tok != "" {
					return tok, nil
				}
			}
			return "", nil
		}),
		BaseUrl: c.decsuiteUrl,
	})

	dashProvider := optState.dashDBProvider
	if dashProvider == nil {
		dashProvider = downloader.DashDBProvider(c.apis, dl)
	}
	c.dash = dash.NewClient(dash.Options{
		DBProvider: dashProvider,
	})

	inferPredictor := optState.inferPredictor
	if inferPredictor == nil {
		inferPredictor = infer.PredictorFunc(func(ctx context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (string, error) {
			api := &tfzapimodelpredict.Api{
				Req: &tfzapimodelpredict.Req{
					Params: &tfzapimodelpredict.ReqParams{
						Dataset:   dataset,
						ModelName: modelId,
						Version:   version,
					},
					Payload: &tfzapimodelpredict.ReqPayload{
						Inputs:          inputs,
						ModelPartitions: partitions,
					},
				},
			}
			status, err := c.apis.Tf().ModelPredict(ctx, api)
			if err != nil {
				return "", err
			}
			if status < 200 || status >= 300 || api.Resp == nil || api.Resp.Payload == nil {
				return "", fmt.Errorf("client: model predict failed with status %d", status)
			}
			return api.Resp.Payload.Outputs, nil
		})
	}

	inferEventSink := optState.inferEventSink
	if inferEventSink == nil {
		emitter := eventz.NewEmitter(c)
		inferEventSink = infer.EventSinkFunc{
			OnTableEvent: emitter.EmitTableEvent,
		}
	}

	inferProvider := optState.inferDBProvider
	if inferProvider == nil {
		inferProvider = downloader.InferDBProvider(c.apis, dl)
	}
	c.infer = infer.NewClient(infer.Options{
		DBProvider: inferProvider,
		Predictor:  inferPredictor,
		EventSink:  inferEventSink,
		Statecache: infer.StatecacheDBProviderFunc(func(ctx context.Context, dataset, name, storeId string) (*sql.DB, error) {
			if c.statecache == nil {
				return nil, fmt.Errorf("client: statecache is not configured")
			}
			return c.statecache.Open(ctx, statecache.GetSqliteOptions{
				Dataset: lakedsz.MustParse(dataset),
				Name:    statecachename.MustParse(name),
				StoreId: storeid.MustParse(storeId),
			})
		}),
		StatecacheUpdater: infer.StatecacheUpdaterFunc(func(ctx context.Context, dataset, name, storeId string, puts []any, deletes []string) error {
			if c.apis == nil || c.apis.Statecache() == nil {
				return fmt.Errorf("client: apis statecache is not configured")
			}
			var rows []statecacheapiupdate.Row
			if len(puts) > 0 {
				putBytes, err := json.Marshal(puts)
				if err == nil {
					_ = json.Unmarshal(putBytes, &rows)
				}
			}
			api := &statecacheapiupdate.Api{
				Req: &statecacheapiupdate.Req{
					Params: &statecacheapiupdate.ReqParams{
						Dataset: lakedsz.MustParse(dataset),
						Name:    statecachename.MustParse(name),
					},
					Query: &statecacheapiupdate.ReqQuery{
						StoreId: storeid.MustParse(storeId),
					},
					Payload: &statecacheapiupdate.ReqPayload{
						Puts:    rows,
						Deletes: deletes,
					},
				},
			}
			_, err := c.apis.Statecache().Update(ctx, api)
			return err
		}),
	})

	if optState.ingestClient != nil {
		c.ingest = optState.ingestClient
	} else {
		ingestClient := optState.httpzClient
		if ingestClient == nil {
			ingestHttpOpts := baseHttpOpts
			ingestHttpOpts.BaseUrl = nil
			ingestClient = httpzclient.New(ctx, ingestHttpOpts)
		}
		for _, f := range optState.httpFilters {
			ingestClient.AddFilter(f)
		}
		c.ingest = ingest.New(ctx, ingest.Options{
			Apis:   c.apis,
			Client: ingestClient,
		})
	}

	return c, nil
}

// Tokens returns the associated token Manager.
func (c *Client) Tokens() *tokens.Manager {
	return c.tokens
}

// Auth returns the associated user authentication workflow client.
func (c *Client) Auth() *auth.Client {
	return c.auth
}

// Ingest returns the lake data ingestion client.
func (c *Client) Ingest() *ingest.Client {
	return c.ingest
}

// Statecache returns the state cache SQLite bundle client.
func (c *Client) Statecache() *statecache.Client {
	return c.statecache
}

// SignURL generates a pre-signed URL with ?i6sig=... using the active dataset credentials in the token manager.
func (c *Client) SignURL(ctx context.Context, method, pathOrURL string, query url.Values, opts ...tokens.SignOptions) (string, error) {
	if c.tokens == nil {
		return "", fmt.Errorf("client: tokens manager is not configured")
	}
	return c.tokens.SignURL(ctx, method, pathOrURL, query, opts...)
}

// SignRequest signs an HTTP request and returns headers map containing {"X-I6-Signature": "<signature>"}.
func (c *Client) SignRequest(ctx context.Context, method, pathOrURL string, query url.Values, bodyBytes []byte, opts ...tokens.SignOptions) (map[string]string, error) {
	if c.tokens == nil {
		return nil, fmt.Errorf("client: tokens manager is not configured")
	}
	return c.tokens.SignRequest(ctx, method, pathOrURL, query, bodyBytes, opts...)
}

// ImportToken inspects, classifies, and activates a credential token into the client's token manager.
func (c *Client) ImportToken(ctx context.Context, tokenStr string, opts tokens.ImportOptions) (*tokens.TokenInfo, error) {
	if c.tokens == nil {
		return nil, fmt.Errorf("client: token manager is not configured")
	}
	return c.tokens.ImportToken(ctx, tokenStr, opts)
}

// NewWithConfig creates a Client initialized with a specific Config struct and optional Option overrides.
func NewWithConfig(ctx context.Context, cfg config.Config, opts ...Option) (*Client, error) {
	allOpts := append([]Option{WithConfig(cfg)}, opts...)
	return New(ctx, allOpts...)
}

// NewFromSpec creates a Client initialized with an sdkspecz.SdkConfig struct and optional Option overrides.
func NewFromSpec(ctx context.Context, spec sdkspecz.SdkConfig, opts ...Option) (*Client, error) {
	allOpts := append([]Option{WithSpecConfig(spec)}, opts...)
	return New(ctx, allOpts...)
}

// Config returns the resolved runtime configuration.
func (c *Client) Config() config.Config {
	return c.config
}

// Token returns the current bearer token resolved from the configured TokenProvider.
func (c *Client) Token(ctx context.Context) (string, error) {
	if c.tokenProvider == nil {
		return "", nil
	}
	tok, err := c.tokenProvider.Token(ctx)
	if err != nil {
		return "", fmt.Errorf("failed to resolve token: %w", err)
	}
	return tok, nil
}

// Apis returns the typed API endpoint catalog from sdkspecz.
func (c *Client) Apis() *sdkspecz.SdkApis {
	return c.apis
}

// Api instantiates a fresh, typed API request struct by ID ready for execution.
func (c *Client) Api(id string) (apiz.Api, error) {
	return c.apis.Api(id)
}

// Do executes an individual API specification call through the appropriate service client.
func (c *Client) Do(ctx context.Context, api apiz.Api) (int, error) {
	spec := api.ApiSpec()
	return apiclientz.Do(ctx, c.ClientForPath(spec.Path), api)
}

// ClientForPath routes an API endpoint path to the appropriate backend service client.
func (c *Client) ClientForPath(path string) *httpzclient.Client {
	if strings.HasPrefix(path, "/api/userz/") {
		return c.userzClient
	}
	if strings.HasPrefix(path, "/api/model/") {
		return c.tfinferClient
	}
	return c.decsuiteClient
}

// BaseUrl returns the primary Decsuite base endpoint URL.
func (c *Client) BaseUrl() *urlz.Url {
	return c.decsuiteUrl
}

// DecsuiteUrl returns the Decsuite base endpoint URL.
func (c *Client) DecsuiteUrl() *urlz.Url {
	return c.decsuiteUrl
}

// TfinferUrl returns the Tfinfer base endpoint URL.
func (c *Client) TfinferUrl() *urlz.Url {
	return c.tfinferUrl
}

// UserzUrl returns the Userz base endpoint URL.
func (c *Client) UserzUrl() *urlz.Url {
	return c.userzUrl
}

// ExtractDatasetFromPath extracts the dataset identifier from an API path when parts[2] is "dataset" (returning parts[3]).
//
// NOTE: Strict positional enforcement:
// Contract mandates that parts[2] MUST be literally "dataset" (e.g. /api/{group}/dataset/{dataset}/...)
// and returns parts[3]. Do NOT use loose substring/indexOf matching here; doing so misidentifies
// non-dataset endpoints (e.g. /api/dataset/...) and breaks token derivation scoping.
// Matches the exact contract in sdkpy (extract_dataset_from_url) and sdkweb (extractDatasetFromUrl).
func ExtractDatasetFromPath(path string) string {
	p := pathz.MustParse(path)
	p.Check(pathz.ValidateOptions{
		Absolute: new(true),
	})
	if p.PartsLen() >= 3 && p.Part(2) == "dataset" {
		checker.Greater(p.PartsLen(), 3, "/dataset not followed by /{dataset}")
		ret := p.Part(3)
		checker.StrNotEmpty(ret, "/dataset/ not followed by /{dataset}")
		return ret
	}
	return ""
}

func extractDatasetFromPath(path string) string {
	return ExtractDatasetFromPath(path)
}

// DecsuiteClient returns the underlying httpzclient.Client for Decsuite.
func (c *Client) DecsuiteClient() *httpzclient.Client {
	return c.decsuiteClient
}

// TfinferClient returns the underlying httpzclient.Client for Tfinfer.
func (c *Client) TfinferClient() *httpzclient.Client {
	return c.tfinferClient
}

// UserzClient returns the underlying httpzclient.Client for Userz.
func (c *Client) UserzClient() *httpzclient.Client {
	return c.userzClient
}

// Sample returns documentation or mocking samples for an API, Func, or Schema.
func (c *Client) Sample(target any) any {
	return sdkspecz.Sample(target)
}
