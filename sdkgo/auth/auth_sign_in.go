package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthexchange"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignin"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignin"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
)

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

func (c *Client) executeSignIn(ctx context.Context, f *authzsignin.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("auth: sign-in input is required")
	}
	tok, err := c.SignIn(ctx, f.Req.Input.Email, f.Req.Input.Password)
	if err != nil {
		return 401, err
	}
	f.Resp = &authzsignin.Resp{
		Output: &authzsignin.RespOutput{
			UserAccessToken:  tok.UserAccessToken,
			UserRefreshToken: tok.UserRefreshToken,
			UserId:           tok.UserId,
			ExpiresAt:        tok.ExpiresAt,
		},
	}
	return 200, nil
}
