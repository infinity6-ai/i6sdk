package infer

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/sqlitez"
)

// QueryOptions configures model inference queries.
type QueryOptions struct {
	// Dataset is the target dataset name.
	Dataset string `json:"dataset"`
	// ModelName is the registered ML model identifier.
	ModelName string `json:"model_name"`
	// Partitions filters the query to specific key-value partition values.
	Partitions map[string]string `json:"partitions,omitempty"`
	// Params provides dynamic model feature input parameters.
	Params any `json:"params,omitempty"`
	// SessionId is the active user session identifier.
	SessionId string `json:"session_id,omitempty"`
	// UserId is the active end-user identifier.
	UserId string `json:"user_id,omitempty"`
	// EventApi specifies an optional telemetry event API endpoint.
	EventApi string `json:"event_api,omitempty"`
	// Limit specifies the maximum number of recommendation candidates.
	Limit int `json:"limit,omitempty"`
	// SqliteUrl provides an optional direct download/local URL for the model database.
	SqliteUrl string `json:"sqlite_url,omitempty"`
}

// Run executes the 3-step inference pipeline:
// Step 1: Local SQLite query '{name}-input' generates candidate tensors.
// Step 2: Server-side TfzModelPredict evaluates candidates.
// Step 3: Local SQLite query '{name}-output' hydrates and ranks results.
func (c *Client) Run(ctx context.Context, opts QueryOptions) (map[string]any, error) {
	if opts.ModelName == "" {
		return nil, fmt.Errorf("infer: model_name is required")
	}
	if opts.Dataset == "" {
		return nil, fmt.Errorf("infer: dataset is required")
	}
	if opts.SessionId == "" || opts.UserId == "" {
		return nil, fmt.Errorf("infer: session_id and user_id are required")
	}
	if opts.EventApi == "" {
		return nil, fmt.Errorf("infer: event_api is required")
	}
	if opts.Params == nil {
		return nil, fmt.Errorf("infer: params is required")
	}

	limit := opts.Limit
	if limit <= 0 {
		limit = 20
	}

	// 1. Download or get cached model SQLite database
	sqlitePath, err := c.Update(ctx, opts)
	if err != nil {
		return nil, fmt.Errorf("infer: failed to update model cache: %w", err)
	}

	conn, err := sqlitez.Open(sqlitePath)
	if err != nil {
		return nil, fmt.Errorf("infer: failed to open model sqlite db: %w", err)
	}
	defer conn.Close()

	// 2. Run Step 1: Input query
	queryInput := fmt.Sprintf("%s-input", opts.ModelName)
	inputsStr, err := conn.NamedStringQuery(ctx, queryInput, opts.Params)
	if err != nil || inputsStr == nil || *inputsStr == "" {
		return nil, fmt.Errorf("infer: input query %q returned no inputs: %w", queryInput, err)
	}

	// Ensure tensor "data" fields that were encoded as JSON strings in SQLite are unmarshaled as arrays
	var rawTensors map[string]any
	if err := json.Unmarshal([]byte(*inputsStr), &rawTensors); err == nil {
		modified := false
		for _, v := range rawTensors {
			if tMap, ok := v.(map[string]any); ok {
				if dataStr, ok := tMap["data"].(string); ok && strings.HasPrefix(strings.TrimSpace(dataStr), "[") {
					var arr []any
					if err := json.Unmarshal([]byte(dataStr), &arr); err == nil {
						tMap["data"] = arr
						modified = true
					}
				}
			}
		}
		if modified {
			if fixedBytes, err := json.Marshal(rawTensors); err == nil {
				fixedStr := string(fixedBytes)
				inputsStr = &fixedStr
			}
		}
	}

	// 3. Run Step 2: Call server-side TensorFlow predict API
	if c.apis == nil {
		return nil, fmt.Errorf("infer: apis client not wired for tfzModelPredict")
	}

	predictVersion := ""
	if opts.Partitions != nil {
		predictVersion = opts.Partitions["version"]
	}
	if predictVersion == "" {
		return nil, fmt.Errorf("infer: partitions['version'] is required")
	}

	predictApi := &tfzapimodelpredict.Api{
		Req: &tfzapimodelpredict.Req{
			Params: &tfzapimodelpredict.ReqParams{
				Dataset:   opts.Dataset,
				ModelName: opts.ModelName,
				Version:   predictVersion,
			},
			Payload: &tfzapimodelpredict.ReqPayload{
				Inputs:          *inputsStr,
				ModelPartitions: opts.Partitions,
			},
		},
	}

	status, err := c.apis.Tf().ModelPredict(ctx, predictApi)
	if err != nil || status < 200 || status >= 300 || predictApi.Resp == nil || predictApi.Resp.Payload == nil {
		return nil, fmt.Errorf("infer: model prediction API failed (status %d): %w", status, err)
	}

	var modelOutputs any
	rawOutputs := predictApi.Resp.Payload.Outputs
	if err := json.Unmarshal([]byte(rawOutputs), &modelOutputs); err != nil {
		modelOutputs = rawOutputs
	}

	// 4. Run Step 3: Output query
	queryOutput := fmt.Sprintf("%s-output", opts.ModelName)
	rawResult, err := conn.NamedJsonQuery(ctx, queryOutput, modelOutputs, limit)
	if err != nil {
		return nil, fmt.Errorf("infer: output query %q failed: %w", queryOutput, err)
	}

	var results map[string]any
	if len(rawResult) > 0 {
		if err := json.Unmarshal(rawResult, &results); err != nil {
			return nil, fmt.Errorf("infer: failed to unmarshal output query results: %w", err)
		}
	}
	if results == nil {
		results = make(map[string]any)
	}

	recId := uuid.NewString()
	results["rec_id"] = recId

	// 5. Send recraw telemetry event (non-fatal)
	storeId := ""
	if opts.Partitions != nil {
		storeId = opts.Partitions["store_id"]
	}

	c.sendRecEvent(
		ctx,
		opts.Dataset,
		opts.ModelName,
		predictVersion,
		storeId,
		opts.SessionId,
		opts.UserId,
		recId,
		"recraw",
		results,
		opts.EventApi,
	)

	return results, nil
}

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
