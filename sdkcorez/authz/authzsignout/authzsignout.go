//go:generate go run -C ../../../mold . schemagen
package authzsignout

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Optional refresh token to revoke on the server.
	RefreshToken string `json:"refresh_token,omitempty"`
}

type Req struct {
	Input *ReqInput `json:"input,omitempty"`
}

type RespOutput struct {
	// Whether sign out and credential clearance succeeded.
	Ok bool `json:"ok"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Auth Sign Out
// Revokes active user session on the server and removes stored credentials.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "auth-sign-out",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientAuth,
		EventApi: "ingest-stream-relevance-fashion-event",
	}
}

type AuthSignOutId struct{}

func (AuthSignOutId) AuthSignOut(ctx context.Context, fn *Func) (int, error) {
	panic("AuthSignOut not implemented: run 'go generate ./...'")
}
