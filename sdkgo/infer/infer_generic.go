package infer

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

func (c *Client) executeGeneric(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	spec := fn.SdkFuncSpec()
	if spec.Id == "" {
		return 400, fmt.Errorf("infer: sdkfunc spec id is empty")
	}

	rawFn, err := json.Marshal(fn)
	if err != nil {
		return 400, fmt.Errorf("infer: failed to marshal sdkfunc request: %w", err)
	}

	var envelope struct {
		Req struct {
			Input      map[string]any    `json:"input"`
			Partitions map[string]string `json:"partitions"`
		} `json:"req"`
	}
	if err := json.Unmarshal(rawFn, &envelope); err != nil {
		return 400, fmt.Errorf("infer: failed to parse sdkfunc request envelope: %w", err)
	}

	partitions := envelope.Req.Partitions
	if partitions == nil {
		partitions = make(map[string]string)
	}
	if partitions["version"] == "" && spec.Version != "" {
		partitions["version"] = spec.Version
	}

	modelName := strings.TrimPrefix(spec.Id, "product-")

	dataset, _ := envelope.Req.Input["dataset"].(string)
	sessionId, _ := envelope.Req.Input["session_id"].(string)
	userId, _ := envelope.Req.Input["user_id"].(string)

	var params any = envelope.Req.Input["params"]
	if params == nil {
		params = envelope.Req.Input
	}

	eventApi := spec.EventApi
	if eventApi == "" {
		eventApi = "none"
	}

	opts := QueryOptions{
		Dataset:    dataset,
		ModelName:  modelName,
		Partitions: partitions,
		Params:     params,
		SessionId:  sessionId,
		UserId:     userId,
		EventApi:   eventApi,
	}

	results, err := c.Run(ctx, opts)
	if err != nil {
		return 500, err
	}

	recId, _ := results["rec_id"].(string)

	var reqGeneric any
	if err := json.Unmarshal(rawFn, &reqGeneric); err != nil {
		return 500, fmt.Errorf("infer: failed to parse request payload: %w", err)
	}
	var reqPayload any = reqGeneric
	if m, ok := reqGeneric.(map[string]any); ok {
		if r, ok := m["req"]; ok {
			reqPayload = r
		}
	}

	selected, err := c.SelectResults(ctx, SelectOptions{
		Dataset:      dataset,
		ModelName:    modelName,
		ModelVersion: partitions["version"],
		SessionId:    sessionId,
		UserId:       userId,
		RecId:        recId,
		EventApi:     eventApi,
		Partitions:   partitions,
		Req:          reqPayload,
		Results:      results,
	})
	if err != nil {
		return 500, fmt.Errorf("infer: select_results failed: %w", err)
	}

	wrapper := map[string]any{
		"resp": map[string]any{
			"output": selected,
		},
	}
	wrappedBytes, err := json.Marshal(wrapper)
	if err != nil {
		return 500, fmt.Errorf("infer: failed to wrap response: %w", err)
	}

	if err := json.Unmarshal(wrappedBytes, fn); err != nil {
		return 500, fmt.Errorf("infer: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}
