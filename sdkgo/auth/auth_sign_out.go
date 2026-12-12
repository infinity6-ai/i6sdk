package auth

import (
	"context"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthlogout"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignout"
)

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
