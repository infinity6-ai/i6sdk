//go:generate go run -C ../../../mold . schemagen
package authzsignup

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
	// Registration status (e.g. verification_email_sent).
	Status string `json:"status"`
	// Registered user identifier.
	UserId string `json:"user_id,omitempty"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Auth Sign Up
// Registers a new user account with email and password credentials.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "auth-sign-up",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientAuth,
		EventApi: "ingest-stream-relevance-fashion-event",
	}
}

type AuthSignUpId struct{}

func (AuthSignUpId) AuthSignUp(ctx context.Context, fn *Func) (int, error) {
	panic("AuthSignUp not implemented: run 'go generate ./...'")
}
