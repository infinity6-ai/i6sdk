package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzme"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignin"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignout"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignup"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Options configures the Auth client.
type Options struct {
	Tokens       *tokens.Manager
	Apis         *sdkspecz.SdkApis
	App          string
	UserzBaseUrl *urlz.Url
}

// Client provides high-level authentication workflows for human users.
type Client struct {
	tokens       *tokens.Manager
	apis         *sdkspecz.SdkApis
	app          string
	userzBaseUrl *urlz.Url
}

// New creates a new Auth client instance.
func New(opts Options) *Client {
	return &Client{
		tokens:       opts.Tokens,
		apis:         opts.Apis,
		app:          opts.App,
		userzBaseUrl: opts.UserzBaseUrl,
	}
}

// GetValidAccessToken retrieves a guaranteed-valid user access token string, silently refreshing if expired.
func (c *Client) GetValidAccessToken(ctx context.Context, skewSeconds ...float64) (string, error) {
	if c.tokens == nil {
		return "", fmt.Errorf("token manager not configured")
	}
	return c.tokens.GetValidAccessToken(ctx, skewSeconds...)
}

// Tokens returns the underlying token Manager.
func (c *Client) Tokens() *tokens.Manager {
	return c.tokens
}

// Execute runs an authentication workflow function.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	switch f := fn.(type) {
	case *authzsignin.Func:
		return c.executeSignIn(ctx, f)
	case *authzsignout.Func:
		return c.executeSignOut(ctx, f)
	case *authzsignup.Func:
		return c.executeSignUp(ctx, f)
	case *authzme.Func:
		return c.executeMe(ctx, f)
	default:
		return 400, fmt.Errorf("auth: unsupported sdkfunc type %T (id %q)", fn, fn.SdkFuncSpec().Id)
	}
}
