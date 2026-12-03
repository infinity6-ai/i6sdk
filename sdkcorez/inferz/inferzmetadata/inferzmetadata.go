//go:generate go run -C ../../../mold . schemagen
package inferzmetadata

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

// TensorDetail describes an input or output tensor signature of a model.
type TensorDetail struct {
	// Tensor name.
	Name string `json:"name"`
	// Tensor index.
	Index int `json:"index"`
	// Tensor dimensions.
	Shape []int `json:"shape"`
	// Tensor data type.
	DType string `json:"dtype"`
}

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset,omitempty"`
	// Registered ML model name.
	ModelName string `json:"model_name"`
}

type ReqPartitions struct {
	// Model version (e.g. v1).
	Version string `json:"version"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
	// Model input tensors.
	Inputs []TensorDetail `json:"inputs"`
	// Model output tensors.
	Outputs []TensorDetail `json:"outputs"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Infer Metadata
// Inspects tensor signatures and input/output shapes of registered ML models.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "infer-metadata",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientInfer,
		EventApi: "ingestz-event-relevance-fashion-event",
	}
}

type InferMetadataId struct{}

func (InferMetadataId) InferMetadata(ctx context.Context, fn *Func) (int, error) {
	panic("InferMetadata not implemented: run 'go generate ./...'")
}
