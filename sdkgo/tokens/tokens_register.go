package tokens

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
)

func (m *Manager) executeTokensRegister(ctx context.Context, f *tokenzregister.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("tokens: register input is required")
	}
	tokenStr := strings.TrimSpace(f.Req.Input.Token)
	if tokenStr == "" {
		return 400, fmt.Errorf("tokens: token string cannot be empty")
	}

	res, err := m.IngestToken(ctx, tokenStr, IngestOptions{
		Dataset: strings.TrimSpace(f.Req.Input.Dataset),
		Offline: f.Req.Input.Offline,
	})
	if err != nil {
		return 500, fmt.Errorf("tokens: register failed: %w", err)
	}

	target := res.Dataset
	if target == "" {
		target = res.UserId
	}

	f.Resp = &tokenzregister.Resp{
		Output: &tokenzregister.RespOutput{
			Type:      string(res.Type),
			Target:    target,
			Dataset:   res.Dataset,
			UserId:    res.UserId,
			ExpiresAt: res.ExpiresAt,
		},
	}
	return 200, nil
}
