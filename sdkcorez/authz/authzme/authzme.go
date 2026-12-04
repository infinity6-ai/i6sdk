//go:generate go run -C ../../../mold . schemagen
package authzme

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Optional bearer access token override.
	AccessToken string `json:"access_token,omitempty"`
}

type Req struct {
	Input *ReqInput `json:"input,omitempty"`
}

type RespOutput struct {
	// Unique user identifier.
	UserId string `json:"user_id"`
	// Redacted user email address.
	EmailRedacted string `json:"email_redacted"`
	// Linked authentication providers (e.g. password, google).
	Providers []string `json:"providers,omitempty"`
	// Account creation timestamp in milliseconds since epoch.
	CreatedAt int64 `json:"created_at,omitempty"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Auth Me
// Retrieves authenticated user profile metadata and identity information.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "auth-me",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientAuth,
		EventApi: "ingest-stream-relevance-fashion-event",
	}
}

type AuthMeId struct{}

func (AuthMeId) AuthMe(ctx context.Context, fn *Func) (int, error) {
	panic("AuthMe not implemented: run 'go generate ./...'")
}
