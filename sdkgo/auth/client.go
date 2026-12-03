package auth

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthexchange"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthlogout"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignin"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignup"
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

// Me fetches the current authenticated user profile, or returns nil if no user is logged in.
func (c *Client) Me(ctx context.Context) (*userapiauthme.RespPayload, error) {
	accessToken, err := c.GetValidAccessToken(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to retrieve valid access token: %w", err)
	}
	if accessToken == "" {
		return nil, nil
	}

	api := &userapiauthme.Api{
		Req: &userapiauthme.Req{
			Headers: &userapiauthme.ReqHeaders{
				Authorization: "Bearer " + accessToken,
			},
		},
	}

	status, err := c.apis.User().AuthMe(ctx, api)
	if err != nil {
		if status == 401 {
			return nil, nil
		}
		return nil, fmt.Errorf("auth me failed (status %d): %w", status, err)
	}
	if status == 401 {
		return nil, nil
	}
	if api.Resp == nil {
		return nil, nil
	}
	return api.Resp.Payload, nil
}

// SignIn authenticates with email and password using PKCE.
func (c *Client) SignIn(ctx context.Context, email, password string) (*tokens.UserToken, error) {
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

// SignUp registers a new account with email and password.
func (c *Client) SignUp(ctx context.Context, email, password string) (*userapiauthpasswordsignup.RespPayload, error) {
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

// SignOut signs out the current user and clears stored credentials.
func (c *Client) SignOut(ctx context.Context) error {
	ut, _ := c.tokens.GetUserToken(ctx)
	if ut != nil && ut.UserRefreshToken != "" {
		logoutApi := &userapiauthlogout.Api{
			Req: &userapiauthlogout.Req{
				Payload: &userapiauthlogout.ReqPayload{
					RefreshToken: ut.UserRefreshToken,
				},
			},
		}
		_, _ = c.apis.User().AuthLogout(ctx, logoutApi)
	}
	return c.tokens.RemoveUserToken(ctx)
}

// Tokens returns the underlying token Manager.
func (c *Client) Tokens() *tokens.Manager {
	return c.tokens
}

// Execute runs an authentication workflow function.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	spec := fn.SdkFuncSpec()
	rawFn, err := json.Marshal(fn)
	if err != nil {
		return 400, err
	}

	switch spec.Id {
	case "auth-sign-in":
		var env struct {
			Req struct {
				Input struct {
					Email    string `json:"email"`
					Password string `json:"password"`
				} `json:"input"`
			} `json:"req"`
		}
		if err := json.Unmarshal(rawFn, &env); err != nil {
			return 400, err
		}
		tok, err := c.SignIn(ctx, env.Req.Input.Email, env.Req.Input.Password)
		if err != nil {
			return 401, err
		}
		wrapper := map[string]any{
			"resp": map[string]any{
				"output": map[string]any{
					"user_access_token":  tok.UserAccessToken,
					"user_refresh_token": tok.UserRefreshToken,
					"user_id":            tok.UserId,
					"expires_at":         tok.ExpiresAt,
				},
			},
		}
		b, _ := json.Marshal(wrapper)
		_ = json.Unmarshal(b, fn)
		return 200, nil

	case "auth-sign-out":
		if err := c.SignOut(ctx); err != nil {
			return 500, err
		}
		wrapper := map[string]any{
			"resp": map[string]any{
				"output": map[string]any{
					"ok": true,
				},
			},
		}
		b, _ := json.Marshal(wrapper)
		_ = json.Unmarshal(b, fn)
		return 200, nil

	case "auth-sign-up":
		var env struct {
			Req struct {
				Input struct {
					Email    string `json:"email"`
					Password string `json:"password"`
				} `json:"input"`
			} `json:"req"`
		}
		if err := json.Unmarshal(rawFn, &env); err != nil {
			return 400, err
		}
		res, err := c.SignUp(ctx, env.Req.Input.Email, env.Req.Input.Password)
		if err != nil {
			return 400, err
		}
		status := "ok"
		if res != nil {
			status = res.Status
		}
		wrapper := map[string]any{
			"resp": map[string]any{
				"output": map[string]any{
					"status": status,
				},
			},
		}
		b, _ := json.Marshal(wrapper)
		_ = json.Unmarshal(b, fn)
		return 200, nil

	case "auth-me":
		profile, err := c.Me(ctx)
		if err != nil {
			return 500, err
		}
		if profile == nil {
			return 401, fmt.Errorf("auth: unauthorized or no active session")
		}
		wrapper := map[string]any{
			"resp": map[string]any{
				"output": profile,
			},
		}
		b, _ := json.Marshal(wrapper)
		_ = json.Unmarshal(b, fn)
		return 200, nil

	default:
		return 400, fmt.Errorf("auth: unknown func id %q", spec.Id)
	}
}
