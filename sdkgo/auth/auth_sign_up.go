package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignup"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignup"
)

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

func (c *Client) executeSignUp(ctx context.Context, f *authzsignup.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("auth: sign-up input is required")
	}
	res, err := c.SignUp(ctx, f.Req.Input.Email, f.Req.Input.Password)
	if err != nil {
		return 400, err
	}
	status := "ok"
	if res != nil {
		status = res.Status
	}
	f.Resp = &authzsignup.Resp{
		Output: &authzsignup.RespOutput{
			Status: status,
		},
	}
	return 200, nil
}
