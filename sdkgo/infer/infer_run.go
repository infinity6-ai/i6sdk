package infer

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
)

func (c *Client) executeRun(ctx context.Context, f *inferzrun.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("infer: run input is required")
	}
	partitions := make(map[string]string)
	if f.Req.Partitions != nil {
		if f.Req.Partitions.Version != "" {
			partitions["version"] = f.Req.Partitions.Version
		}
		if f.Req.Partitions.StoreId != "" {
			partitions["store_id"] = f.Req.Partitions.StoreId
		}
	}
	if partitions["version"] == "" {
		partitions["version"] = "v1"
	}
	opts := QueryOptions{
		Dataset:    f.Req.Input.Dataset.Get(),
		ModelName:  f.Req.Input.ModelName,
		Partitions: partitions,
		Params:     f.Req.Input.Params,
		SessionId:  f.Req.Input.SessionId,
		UserId:     f.Req.Input.UserId,
		Limit:      f.Req.Input.Limit,
		EventApi:   f.SdkFuncSpec().EventApi,
	}
	results, err := c.Run(ctx, opts)
	if err != nil {
		return 500, err
	}
	recId, _ := results["rec_id"].(string)
	f.Resp = &inferzrun.Resp{
		Output: &inferzrun.RespOutput{
			RecId:   recId,
			Results: results,
		},
	}
	return 200, nil
}
