//go:generate go run -C ../../../mold . schemagen
package authzsignin

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Account email address.
	Email string `json:"email"`
	// Account password.
	Password string `json:"password"`
	// Client application identifier.
	App string `json:"app,omitempty"`
}

type Req struct {
	Input *ReqInput `json:"input,omitempty"`
}

type RespOutput struct {
	// User access token string.
	UserAccessToken string `json:"user_access_token"`
	// User refresh token string.
	UserRefreshToken string `json:"user_refresh_token"`
	// Authenticated user identifier.
	UserId string `json:"user_id"`
	// Expiration timestamp in seconds since epoch.
	ExpiresAt int64 `json:"expires_at"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Auth Sign In
// Authenticates a user with email and password via PKCE and caches credentials.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "auth-sign-in",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientAuth,
		EventApi: "ingestz-event-relevance-fashion-event",
	}
}

type AuthSignInId struct{}

func (AuthSignInId) AuthSignIn(ctx context.Context, fn *Func) (int, error) {
	panic("AuthSignIn not implemented: run 'go generate ./...'")
}
