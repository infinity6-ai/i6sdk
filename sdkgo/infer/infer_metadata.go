package infer

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelmetadata"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzmetadata"
)

func (c *Client) executeMetadata(ctx context.Context, f *inferzmetadata.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("infer: metadata input is required")
	}
	ver := "v1"
	if f.Req.Partitions != nil && f.Req.Partitions.Version != "" {
		ver = f.Req.Partitions.Version
	}
	metaApi := &tfzapimodelmetadata.Api{
		Req: &tfzapimodelmetadata.Req{
			Params: &tfzapimodelmetadata.ReqParams{
				ModelName: f.Req.Input.ModelName,
				Version:   ver,
			},
		},
	}
	status, err := c.apis.Tf().ModelMetadataGet(ctx, metaApi)
	if err != nil {
		return status, err
	}
	if metaApi.Resp != nil && metaApi.Resp.Payload != nil {
		inputs := make([]inferzmetadata.TensorDetail, len(metaApi.Resp.Payload.Inputs))
		for i, td := range metaApi.Resp.Payload.Inputs {
			inputs[i] = inferzmetadata.TensorDetail{
				Name:  td.Name,
				Index: td.Index,
				Shape: td.Shape,
				DType: td.DType,
			}
		}
		outputs := make([]inferzmetadata.TensorDetail, len(metaApi.Resp.Payload.Outputs))
		for i, td := range metaApi.Resp.Payload.Outputs {
			outputs[i] = inferzmetadata.TensorDetail{
				Name:  td.Name,
				Index: td.Index,
				Shape: td.Shape,
				DType: td.DType,
			}
		}
		f.Resp = &inferzmetadata.Resp{
			Output: &inferzmetadata.RespOutput{
				Inputs:  inputs,
				Outputs: outputs,
			},
		}
	}
	return 200, nil
}
