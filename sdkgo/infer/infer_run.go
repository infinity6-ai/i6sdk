package infer

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// QueryOptions configures dynamic model inference queries.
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
	// EventTable specifies an optional dedicated lake table for telemetry ingestion.
	EventTable laketbnamez.TableName `json:"event_table,omitempty"`
	// Limit specifies the maximum number of recommendation candidates.
	Limit int `json:"limit,omitempty"`
}

// Run executes the 3-step inference pipeline:
// Step 1: Pre-select SQLite query '{name}-input' generates candidate tensors.
// Step 2: Remote predictor evaluates candidate tensors.
// Step 3: Post-select SQLite query '{name}-output' hydrates and ranks recommendations.
func (c *Client) Run(ctx context.Context, opts QueryOptions) (map[string]any, error) {
	if opts.ModelName == "" {
		return nil, fmt.Errorf("infer: model_name is required")
	}
	if opts.Dataset == "" {
		return nil, fmt.Errorf("infer: dataset is required")
	}
	if c.dbProvider == nil {
		return nil, fmt.Errorf("infer: DBProvider is not configured")
	}
	if c.predictor == nil {
		return nil, fmt.Errorf("infer: ModelPredictor is not configured")
	}

	limit := opts.Limit
	if limit <= 0 {
		limit = 20
	}

	db, err := c.dbProvider.OpenDB(ctx, opts.Dataset, opts.ModelName, opts.Partitions)
	if err != nil {
		return nil, fmt.Errorf("infer: failed to resolve sqlite db: %w", err)
	}
	defer db.Close()

	// 1. Run Step 1: Input query
	queryInput := fmt.Sprintf("%s-input", opts.ModelName)
	paramsBytes, err := json.Marshal(opts.Params)
	if err != nil {
		return nil, fmt.Errorf("infer: failed to marshal params: %w", err)
	}

	inputsBytes, err := sqliteExec(ctx, db, queryInput, string(paramsBytes))
	if err != nil || len(inputsBytes) == 0 {
		return nil, fmt.Errorf("infer: input query %q returned no inputs: %w", queryInput, err)
	}

	// Unmarshal string-encoded "data" arrays if needed
	var rawTensors map[string]any
	inputsStr := string(inputsBytes)
	if err := json.Unmarshal(inputsBytes, &rawTensors); err == nil {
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
				inputsStr = string(fixedBytes)
			}
		}
	}

	// 2. Run Step 2: Prediction
	predictVersion := ""
	if opts.Partitions != nil {
		predictVersion = opts.Partitions["version"]
	}
	if predictVersion == "" {
		return nil, fmt.Errorf("infer: partitions['version'] is required")
	}

	predictCtx := sdkspecz.WithDataset(ctx, opts.Dataset)
	rawOutputs, err := c.predictor.Predict(predictCtx, opts.Dataset, opts.ModelName, predictVersion, opts.Partitions, inputsStr)
	if err != nil {
		return nil, fmt.Errorf("infer: model prediction failed: %w", err)
	}

	// 3. Run Step 3: Output query
	queryOutput := fmt.Sprintf("%s-output", opts.ModelName)
	rawResult, err := sqliteExec(ctx, db, queryOutput, rawOutputs, limit)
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

	if c.eventSink != nil {
		if opts.EventTable.Optional().Or("") != "" {
			telemetryRecord := map[string]any{
				"id":            uuid.NewString(),
				"rec_id":        recId,
				"dataset":       opts.Dataset,
				"store_id":      opts.Partitions["store_id"],
				"model_id":      opts.ModelName,
				"model_version": predictVersion,
				"partitions":    opts.Partitions,
				"params":        opts.Params,
				"pre_select": map[string]any{
					"rec_id":  recId,
					"results": results["results"],
				},
				"created_at": time.Now().UTC().Format(time.RFC3339Nano),
			}
			err = c.eventSink.EmitTableEvent(ctx, opts.EventTable, telemetryRecord)
			errorz.Check(err)
		} else if opts.EventApi != "" && opts.EventApi != "none" {
			evt := TelemetryEvent{
				Dataset:    opts.Dataset,
				Id:         uuid.NewString(),
				CreatedAt:  time.Now().UTC().Format(time.RFC3339Nano),
				Partitions: opts.Partitions,
				Params:     opts.Params,
				InferPreSelect: &TelemetryInfer{
					Model: TelemetryModel{
						Id:      opts.ModelName,
						Version: predictVersion,
					},
					Payload: results,
				},
			}
			err = c.eventSink.EmitPreSelect(ctx, opts.EventApi, evt)
			errorz.Check(err)
		}
	}

	return results, nil
}
