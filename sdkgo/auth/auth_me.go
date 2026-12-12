package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzme"
)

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

	status, err := c.apis.User().AuthMeGet(ctx, api)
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
