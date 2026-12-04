package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignin"
)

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
