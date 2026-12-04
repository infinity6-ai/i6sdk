//go:generate go run -C ../../../mold . schemagen
package tokenzregister

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Raw token string or Ed25519 private key.
	Token string `json:"token"`
	// Target dataset identifier override.
	Dataset string `json:"dataset,omitempty"`
	// Bypass network verification and register token locally.
	Offline bool `json:"offline,omitempty"`
}

type Req struct {
	Input *ReqInput `json:"input,omitempty"`
}

type RespOutput struct {
	// Identified token category (user_access, user_refresh, dataset_refresh, or dataset_bearer).
	Type string `json:"type"`
	// Target identity (user ID or dataset).
	Target string `json:"target,omitempty"`
	// Target dataset identifier if applicable.
	Dataset string `json:"dataset,omitempty"`
	// Authenticated user identifier if applicable.
	UserId string `json:"user_id,omitempty"`
	// Expiration timestamp in epoch milliseconds (0 if non-expiring).
	ExpiresAt int64 `json:"expires_at,omitempty"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Tokens Register
// Registers and activates an authentication token or machine key into the client token store.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "tokens-register",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientTokens,
		EventApi: "ingestz-event-relevance-fashion-event",
	}
}

type TokensRegisterId struct{}

func (TokensRegisterId) TokensRegister(ctx context.Context, fn *Func) (int, error) {
	panic("TokensRegister not implemented: run 'go generate ./...'")
}
