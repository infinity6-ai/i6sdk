package tokens

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzaccess"
)

func (m *Manager) executeTokensAccess(ctx context.Context, f *tokenzaccess.Func) (int, error) {
	skew := 0.0
	if f.Req != nil && f.Req.Input != nil {
		skew = f.Req.Input.SkewSeconds
	}
	token, err := m.GetValidAccessToken(ctx, skew)
	if err != nil {
		return 500, err
	}
	f.Resp = &tokenzaccess.Resp{
		Output: &tokenzaccess.RespOutput{
			AccessToken: token,
		},
	}
	return 200, nil
}
