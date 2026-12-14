package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthexchange"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthlogout"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignin"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignup"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Options configures an auth Client.
type Options struct {
	Tokens *tokens.Manager
	Apis   *sdkspecz.SdkApis
	App    string
}

// Client provides high-level authentication workflows for human users.
type Client struct {
	tokens *tokens.Manager
	apis   *sdkspecz.SdkApis
	app    string
}

// NewClient creates an initialized auth Client.
func NewClient(opts Options) *Client {
	return &Client{
		tokens: opts.Tokens,
		apis:   opts.Apis,
		app:    opts.App,
	}
}

// Tokens returns the underlying token Manager.
func (c *Client) Tokens() *tokens.Manager {
	return c.tokens
}

// GetValidAccessToken retrieves an active user access token from the token manager using the default skew.
func (c *Client) GetValidAccessToken(ctx context.Context) (string, error) {
	if c.tokens == nil {
		return "", fmt.Errorf("token manager is not configured")
	}
	return c.tokens.GetValidAccessToken(ctx)
}

// GetValidAccessTokenWithSkew retrieves an active user access token applying a custom refresh skew window in seconds.
func (c *Client) GetValidAccessTokenWithSkew(ctx context.Context, skewSeconds float64) (string, error) {
	if c.tokens == nil {
		return "", fmt.Errorf("token manager is not configured")
	}
	return c.tokens.GetValidAccessTokenWithSkew(ctx, skewSeconds)
}

// SignIn authenticates with email and password using standard PKCE authorization code exchange.
func (c *Client) SignIn(ctx context.Context, email, password string) (*tokens.UserToken, error) {
	if c.apis == nil {
		return nil, fmt.Errorf("cannot sign in: apis client is not configured")
	}
	if c.tokens == nil {
		return nil, fmt.Errorf("cannot sign in: token manager is not configured")
	}

	verifier, err := GenerateCodeVerifier()
	if err != nil {
		return nil, fmt.Errorf("failed to generate code verifier: %w", err)
	}
	challenge := GenerateCodeChallenge(verifier)

	signInApi := &userapiauthpasswordsignin.Api{
		Req: &userapiauthpasswordsignin.Req{
			Payload: &userapiauthpasswordsignin.ReqPayload{
				Email:         email,
				Password:      password,
				CodeChallenge: challenge,
				App:           c.app,
			},
		},
	}

	status, err := c.apis.User().AuthPasswordSignin(ctx, signInApi)
	if err != nil {
		return nil, fmt.Errorf("password sign-in failed (status %d): %w", status, err)
	}
	if signInApi.Resp == nil || signInApi.Resp.Payload == nil || signInApi.Resp.Payload.Code == "" {
		return nil, fmt.Errorf("password sign-in failed: no authorization code returned")
	}

	exchangeApi := &userapiauthexchange.Api{
		Req: &userapiauthexchange.Req{
			Payload: &userapiauthexchange.ReqPayload{
				Code:         signInApi.Resp.Payload.Code,
				CodeVerifier: verifier,
			},
		},
	}

	status, err = c.apis.User().AuthExchange(ctx, exchangeApi)
	if err != nil {
		return nil, fmt.Errorf("code exchange failed (status %d): %w", status, err)
	}
	if exchangeApi.Resp == nil || exchangeApi.Resp.Payload == nil {
		return nil, fmt.Errorf("code exchange failed: no token payload returned")
	}

	payload := exchangeApi.Resp.Payload
	userToken := &tokens.UserToken{
		UserAccessToken:       payload.UserAccessToken,
		UserRefreshToken:      payload.UserRefreshToken,
		UserId:                payload.UserId,
		ExpiresAt:             payload.ExpiresAt,
		RefreshTokenExpiresAt: &payload.RefreshTokenExpiresAt,
	}

	if err := c.tokens.SetUserToken(ctx, userToken); err != nil {
		return nil, fmt.Errorf("failed to store user token: %w", err)
	}

	return userToken, nil
}

// SignUp registers a new account using email and password.
func (c *Client) SignUp(ctx context.Context, email, password string) (*userapiauthpasswordsignup.RespPayload, error) {
	if c.apis == nil {
		return nil, fmt.Errorf("cannot sign up: apis client is not configured")
	}

	signUpApi := &userapiauthpasswordsignup.Api{
		Req: &userapiauthpasswordsignup.Req{
			Payload: &userapiauthpasswordsignup.ReqPayload{
				Email:    email,
				Password: password,
				App:      c.app,
			},
		},
	}

	status, err := c.apis.User().AuthPasswordSignup(ctx, signUpApi)
	if err != nil {
		return nil, fmt.Errorf("password sign-up failed (status %d): %w", status, err)
	}
	if signUpApi.Resp == nil {
		return nil, nil
	}

	return signUpApi.Resp.Payload, nil
}

// SignOut logs out the current user, invalidates the server session, and clears stored credentials.
func (c *Client) SignOut(ctx context.Context) error {
	if c.tokens == nil {
		return nil
	}
	ut, _ := c.tokens.GetUserToken(ctx)
	if ut != nil && ut.UserRefreshToken != "" && c.apis != nil {
		logoutApi := &userapiauthlogout.Api{
			Req: &userapiauthlogout.Req{
				Payload: &userapiauthlogout.ReqPayload{
					RefreshToken: ut.UserRefreshToken,
				},
			},
		}
		_, _ = c.apis.User().AuthLogout(ctx, logoutApi)
	}

	if err := c.tokens.RemoveUserToken(ctx); err != nil {
		return fmt.Errorf("failed to clear user credentials: %w", err)
	}

	return nil
}

// Me retrieves current user profile information or returns nil if not logged in.
func (c *Client) Me(ctx context.Context) (*userapiauthme.RespPayload, error) {
	accessToken, err := c.GetValidAccessToken(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to retrieve valid access token: %w", err)
	}
	if accessToken == "" {
		return nil, nil
	}
	if c.apis == nil {
		return nil, fmt.Errorf("cannot fetch user profile: apis client is not configured")
	}

	api := &userapiauthme.Api{
		Req: &userapiauthme.Req{
			Headers: &userapiauthme.ReqHeaders{
				Authorization: "Bearer " + accessToken,
			},
		},
	}

	status, err := c.apis.User().AuthMeGet(ctx, api)
	if err != nil {
		if status == 401 {
			return nil, nil
		}
		return nil, fmt.Errorf("auth me failed (status %d): %w", status, err)
	}
	if status == 401 || api.Resp == nil {
		return nil, nil
	}

	return api.Resp.Payload, nil
}
