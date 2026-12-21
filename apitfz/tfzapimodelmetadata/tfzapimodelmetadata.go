package tfzapimodelmetadata

import (
	"context"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

// TensorDetail describes an input or output tensor of a model.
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

type ReqParams struct {
	// Model name.
	ModelName string `json:"model_name"`
	// Model version.
	Version string `json:"version"`
}

type Req struct {
	Params *ReqParams `json:"params,omitempty"`
}

// Response containing the model tensors.
type RespPayload struct {
	// Model input tensors.
	Inputs []TensorDetail `json:"inputs"`
	// Model output tensors.
	Outputs []TensorDetail `json:"outputs"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// Get Model Metadata
// Gets the input and output tensors of a model version.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: "GET",
		Path:   "/api/model/metadata/{model_name}/{version}",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					// Served by tfinfer, like tf-model-predict; without it the generated SDKs call decsuite.
					"servname": "tfinfer",
				},
			}
		},
	}
}

type TfModelMetadataGetId struct{}

func (TfModelMetadataGetId) TfModelMetadataGet(ctx context.Context, api *Api) (int, error) {
	panic("TfzModelMetadataGet not implemented: run 'go generate ./...'")
}
