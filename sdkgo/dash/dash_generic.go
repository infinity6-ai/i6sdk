package dash

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

func (c *Client) executeGeneric(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	spec := fn.SdkFuncSpec()
	if spec.Id == "" {
		return 400, fmt.Errorf("dash: sdkfunc spec id is empty")
	}

	rawFn, err := json.Marshal(fn)
	if err != nil {
		return 400, fmt.Errorf("dash: failed to marshal sdkfunc request: %w", err)
	}

	var envelope struct {
		Req struct {
			Input struct {
				Dataset  string `json:"dataset"`
				DashName string `json:"dash_name"`
				Params   any    `json:"params"`
			} `json:"input"`
			Partitions map[string]string `json:"partitions"`
		} `json:"req"`
	}
	if err := json.Unmarshal(rawFn, &envelope); err != nil {
		return 400, fmt.Errorf("dash: failed to parse sdkfunc request envelope: %w", err)
	}

	partitions := envelope.Req.Partitions
	if partitions == nil {
		partitions = make(map[string]string)
	}
	if partitions["version"] == "" && spec.Version != "" {
		partitions["version"] = spec.Version
	}

	dashName := spec.Id
	if spec.Id == "dash-query" && envelope.Req.Input.DashName != "" {
		dashName = envelope.Req.Input.DashName
	}

	opts := QueryOptions{
		Dataset:    envelope.Req.Input.Dataset,
		DashName:   dashName,
		Table:      spec.Table,
		Partitions: partitions,
		Params:     envelope.Req.Input.Params,
	}

	rawRet, err := c.QueryRaw(ctx, opts)
	if err != nil {
		return 500, err
	}

	if len(rawRet) == 0 {
		return 200, nil
	}

	// Wrap rawRet into {"resp": {"output": <rawRet>}} and unmarshal back into the typed sdkfunc struct
	wrapper := map[string]any{
		"resp": map[string]json.RawMessage{
			"output": rawRet,
		},
	}
	wrappedBytes, err := json.Marshal(wrapper)
	if err != nil {
		return 500, fmt.Errorf("dash: failed to wrap response: %w", err)
	}

	if err := json.Unmarshal(wrappedBytes, fn); err != nil {
		return 500, fmt.Errorf("dash: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}
