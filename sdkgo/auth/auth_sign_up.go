package auth

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignup"
)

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
