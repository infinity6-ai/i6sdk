//go:generate go run -C ../../../mold . schemagen
package tokenzingest

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
}

type Req struct {
	Input *ReqInput `json:"input,omitempty"`
}

type RespOutput struct {
	// Signed dataset ingestion token.
	IngestToken string `json:"ingest_token"`
	// Target dataset identifier.
	Dataset string `json:"dataset"`
	// Expiration timestamp in seconds since epoch.
	ExpiresAt int64 `json:"expires_at"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Tokens Ingest
// Retrieves and caches a signed ingest token for a target dataset.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "tokens-ingest",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientTokens,
		EventApi: "ingest-stream-relevance-fashion-event",
	}
}

type TokensIngestId struct{}

func (TokensIngestId) TokensIngest(ctx context.Context, fn *Func) (int, error) {
	panic("TokensIngest not implemented: run 'go generate ./...'")
}
