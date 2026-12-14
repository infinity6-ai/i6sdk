package client

import (
	"context"
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/gox/routez/apiclientz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/infinity6-ai/i6sdk/sdkgov2/auth"
	"github.com/infinity6-ai/i6sdk/sdkgov2/config"
	"github.com/infinity6-ai/i6sdk/sdkgov2/dash"
	"github.com/infinity6-ai/i6sdk/sdkgov2/infer"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

type authSkipKey struct{}
type tokenOverrideKey struct{}

// WithAuthSkip instructs the client HTTP transport to skip injecting an Authorization header.
func WithAuthSkip(ctx context.Context) context.Context {
	return context.WithValue(ctx, authSkipKey{}, true)
}

// WithTokenOverride overrides the Authorization bearer token for a specific request context.
func WithTokenOverride(ctx context.Context, token string) context.Context {
	return context.WithValue(ctx, tokenOverrideKey{}, token)
}

// Client is the primary entrypoint for communicating with Infinity6 backend services.
type Client struct {
	config        config.Config
	tokenProvider TokenProvider
	tokens        *tokens.Manager
	auth          *auth.Client
	dash          *dash.Client
	infer         *infer.Client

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
		if reqCtx.Value(authSkipKey{}) == true {
			return next(reqCtx, req)
		}
		if req.Headers.Get("Authorization") != "" {
			return next(reqCtx, req)
		}

		if override, ok := reqCtx.Value(tokenOverrideKey{}).(string); ok && override != "" {
			req.Headers.Set("Authorization", "Bearer "+override)
			return next(reqCtx, req)
		}

		if c.tokenProvider != nil {
			tok, err := c.tokenProvider.Token(reqCtx)
			if err != nil {
				return nil, fmt.Errorf("failed to retrieve authorization token: %w", err)
			}
			if tok != "" {
				req.Headers.Set("Authorization", "Bearer "+tok)
			}
		}

		return next(reqCtx, req)
	}

	decOpts := optState.httpOptions
	decOpts.BaseUrl = decUrl
	c.decsuiteClient = httpzclient.New(ctx, decOpts)
	c.decsuiteClient.AddFilter(authFilter)

	tfOpts := optState.httpOptions
	tfOpts.BaseUrl = tfUrl
	c.tfinferClient = httpzclient.New(ctx, tfOpts)
	c.tfinferClient.AddFilter(authFilter)

	userOpts := optState.httpOptions
	userOpts.BaseUrl = userUrl
	c.userzClient = httpzclient.New(ctx, userOpts)
	c.userzClient.AddFilter(authFilter)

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

	c.dash = dash.NewClient(dash.Options{
		DBProvider: optState.dashDBProvider,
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
		emitTelemetry := func(ctx context.Context, eventApi string, evt infer.TelemetryEvent, kind string) error {
			if eventApi == "" || eventApi == "none" {
				return nil
			}

			targetApi, ok := sdkspecz.FindApi(eventApi)
			if !ok {
				cleanEventApi := strings.ReplaceAll(strings.ToLower(eventApi), "_", "-")
				for _, a := range sdkspecz.Apis() {
					id := strings.ToLower(a.ApiSpec().Id)
					if id == cleanEventApi ||
						strings.EqualFold(strings.ReplaceAll(id, "-", ""), strings.ReplaceAll(cleanEventApi, "-", "")) ||
						strings.HasSuffix(id, cleanEventApi) {
						targetApi = a
						ok = true
						break
					}
				}
			}
			if !ok || targetApi == nil {
				return fmt.Errorf("client: unrecognized inference telemetry event api %q", eventApi)
			}

			apiType := reflect.TypeOf(targetApi)
			if apiType.Kind() == reflect.Ptr {
				apiType = apiType.Elem()
			}
			apiInstance, ok := reflect.New(apiType).Interface().(apiz.Api)
			if !ok {
				return fmt.Errorf("client: failed to instantiate api %T", targetApi)
			}

			evtMap := map[string]any{
				"id":         uuid.NewString(),
				"created_at": time.Now().UTC().Format(time.RFC3339Nano),
				kind: map[string]any{
					"model": map[string]any{
						"id":      evt.ModelId,
						"version": evt.ModelVersion,
					},
					"payload": evt.Payload,
				},
			}
			if evt.Partitions != nil {
				evtMap["partitions"] = evt.Partitions
				var partMap map[string]any
				partBytes, _ := json.Marshal(evt.Partitions)
				if json.Unmarshal(partBytes, &partMap) == nil {
					if storeId, ok := partMap["store_id"].(string); ok && storeId != "" {
						evtMap["store_id"] = storeId
					}
				}
			}
			if evt.Params != nil {
				evtMap["params"] = evt.Params
				var paramsMap map[string]any
				paramBytes, _ := json.Marshal(evt.Params)
				if json.Unmarshal(paramBytes, &paramsMap) == nil {
					if sessionId, ok := paramsMap["session_id"].(string); ok && sessionId != "" {
						evtMap["session_id"] = sessionId
					}
					if userId, ok := paramsMap["user_id"].(string); ok && userId != "" {
						evtMap["user_id"] = userId
					}
				}
			}
			if _, ok := evtMap["store_id"]; !ok {
				evtMap["store_id"] = "1"
			}
			if _, ok := evtMap["session_id"]; !ok {
				evtMap["session_id"] = "sess-" + uuid.NewString()[:8]
			}

			envelope := map[string]any{
				"req": map[string]any{
					"params": map[string]any{
						"dataset": evt.Dataset,
					},
					"payload": map[string]any{
						"data": []any{evtMap},
					},
				},
			}

			envelopeBytes, err := json.Marshal(envelope)
			if err != nil {
				return fmt.Errorf("client: failed to marshal telemetry envelope: %w", err)
			}

			if err := json.Unmarshal(envelopeBytes, apiInstance); err != nil {
				return fmt.Errorf("client: failed to unmarshal telemetry into api instance %T: %w", apiInstance, err)
			}

			_, err = c.Do(ctx, apiInstance)
			return err
		}

		inferEventSink = infer.EventSinkFunc{
			OnPreSelect: func(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
				return emitTelemetry(ctx, eventApi, evt, "infer_pre_select")
			},
			OnPostSelect: func(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
				return emitTelemetry(ctx, eventApi, evt, "infer_post_select")
			},
		}
	}

	c.infer = infer.NewClient(infer.Options{
		DBProvider: optState.inferDBProvider,
		Predictor:  inferPredictor,
		EventSink:  inferEventSink,
	})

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

// Dash returns the analytical query engine client.
func (c *Client) Dash() *dash.Client {
	return c.dash
}

// Infer returns the recommendation inference client.
func (c *Client) Infer() *infer.Client {
	return c.infer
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

// Do executes an individual API specification call through the appropriate service client.
func (c *Client) Do(ctx context.Context, api apiz.Api) (int, error) {
	spec := api.ApiSpec()
	targetClient := c.ClientForPath(spec.Path)
	if spec.Desc != nil {
		if desc := spec.Desc(); desc != nil && desc.Labels != nil && desc.Labels[speclabeltokentype.Key] == speclabeltokentype.None {
			ctx = WithAuthSkip(ctx)
		}
	}
	return apiclientz.Do(ctx, targetClient, api)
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
