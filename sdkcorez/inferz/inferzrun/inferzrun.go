//go:generate go run -C ../../../mold . schemagen
package inferzrun

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Registered ML model name.
	ModelName string `json:"model_name"`
	// Dynamic model feature parameters.
	Params map[string]any `json:"params,omitempty"`
	// Active user session identifier.
	SessionId string `json:"session_id,omitempty"`
	// Active user identifier.
	UserId string `json:"user_id,omitempty"`
	// Maximum recommendation candidates.
	Limit int `json:"limit,omitempty"`
}

type ReqPartitions struct {
	// Model version (e.g. v1).
	Version string `json:"version,omitempty"`
	// Store or domain partition identifier.
	StoreId string `json:"store_id,omitempty"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
	// Unique recommendation batch identifier.
	RecId string `json:"rec_id"`
	// Raw hydrated inference results.
	Results any `json:"results,omitempty"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Infer Run
// Executes model scoring pipeline against local SQLite models.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "infer-run",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientInfer,
		EventApi: "ingestz-event-relevance-fashion-event",
	}
}

type InferRunId struct{}

func (InferRunId) InferRun(ctx context.Context, fn *Func) (int, error) {
	panic("InferRun not implemented: run 'go generate ./...'")
}
