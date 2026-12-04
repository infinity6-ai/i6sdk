//go:generate go run -C ../../../mold . schemagen
package tokenzaccess

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Clock skew allowance in seconds.
	SkewSeconds float64 `json:"skew_seconds,omitempty"`
}

type Req struct {
	Input *ReqInput `json:"input,omitempty"`
}

type RespOutput struct {
	// Guaranteed-valid access token string.
	AccessToken string `json:"access_token"`
	// Expiration timestamp in seconds since epoch.
	ExpiresAt int64 `json:"expires_at"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Tokens Access
// Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "tokens-access",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientTokens,
		EventApi: "ingest-stream-relevance-fashion-event",
	}
}

type TokensAccessId struct{}

func (TokensAccessId) TokensAccess(ctx context.Context, fn *Func) (int, error) {
	panic("TokensAccess not implemented: run 'go generate ./...'")
}
