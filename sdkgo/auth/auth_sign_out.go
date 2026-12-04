package auth

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignout"
)

func (c *Client) executeSignOut(ctx context.Context, f *authzsignout.Func) (int, error) {
	if err := c.SignOut(ctx); err != nil {
		return 500, err
	}
	f.Resp = &authzsignout.Resp{
		Output: &authzsignout.RespOutput{
			Ok: true,
		},
	}
	return 200, nil
}
