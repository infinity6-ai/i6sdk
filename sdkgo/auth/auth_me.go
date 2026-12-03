package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzme"
)

func (c *Client) executeMe(ctx context.Context, f *authzme.Func) (int, error) {
	profile, err := c.Me(ctx)
	if err != nil {
		return 500, err
	}
	if profile == nil {
		return 401, fmt.Errorf("auth: unauthorized or no active session")
	}
	f.Resp = &authzme.Resp{
		Output: &authzme.RespOutput{
			UserId:        profile.UserId,
			EmailRedacted: profile.EmailRedacted,
			Providers:     profile.Providers,
			CreatedAt:     profile.CreatedAt,
		},
	}
	return 200, nil
}
