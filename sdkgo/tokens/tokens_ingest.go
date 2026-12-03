package tokens

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzingest"
)

func (m *Manager) executeTokensIngest(ctx context.Context, f *tokenzingest.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("tokens: ingest token input is required")
	}
	tok, err := m.GetValidDatasetAccessToken(ctx, f.Req.Input.Dataset.Get())
	if err != nil {
		return 500, err
	}
	f.Resp = &tokenzingest.Resp{
		Output: &tokenzingest.RespOutput{
			IngestToken: tok,
			Dataset:     f.Req.Input.Dataset.Get(),
		},
	}
	return 200, nil
}
