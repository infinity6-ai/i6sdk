package infer

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferspeczv2"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer/internal/infernav"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Client coordinates local candidate generation, model prediction, and hydration.
type Client struct {
	dbProvider DBProvider
	predictor  ModelPredictor
	eventSink  EventSink
}

// NewClient creates an initialized infer Client.
func NewClient(opts Options) *Client {
	return &Client{
		dbProvider: opts.DBProvider,
		predictor:  opts.Predictor,
		eventSink:  opts.EventSink,
	}
}

// Execute runs an inference workflow function through the pipeline (supporting both v1 and v2).
func (c *Client) Execute(ctx context.Context, fn any, opts ...ExecuteOption) (int, error) {
	if fn == nil {
		panic("infer: fn cannot be nil")
	}

	if c.dbProvider == nil {
		return 500, fmt.Errorf("infer: DBProvider is not configured")
	}
	if c.predictor == nil {
		return 500, fmt.Errorf("infer: ModelPredictor is not configured")
	}

	if fnV2, ok := fn.(inferspeczv2.InferFunc); ok {
		return c.executeV2(ctx, fnV2, opts...)
	}

	if fnV1, ok := fn.(inferfuncz.InferFunc); ok {
		return c.executeV1(ctx, fnV1, opts...)
	}

	return 400, fmt.Errorf("infer: unsupported infer func type %T", fn)
}

func (c *Client) executeV2(ctx context.Context, fn inferspeczv2.InferFunc, opts ...ExecuteOption) (int, error) {
	var execOpts ExecuteOptions
	for _, opt := range opts {
		if opt != nil {
			opt(&execOpts)
		}
	}

	sink := c.eventSink
	if execOpts.EventSink != nil {
		sink = execOpts.EventSink
	}

	cb := execOpts.Callback
	if cb == nil {
		cb = DefaultCallback
	}

	spec := fn.InferSpecV2()
	refs := fn.InferDataRefsV2()
	if refs == nil {
		return 400, fmt.Errorf("infer: function has no data refs")
	}

	partitions := infernav.GetPartitionsFromSchema(refs.Partitions)
	if partitions == nil {
		partitions = make(map[string]string)
	}

	dataset := sdkspecz.DatasetFromContext(ctx)
	if dataset == "" {
		if ds := infernav.GetDatasetFromParams(refs.Params); ds.Optional().Or("") != "" {
			dataset = ds.Optional().Or("")
		}
	}
	if dataset == "" {
		if fnV1, ok := fn.(inferfuncz.InferFunc); ok {
			if v1Refs := fnV1.InferDataRefs(); v1Refs != nil && v1Refs.Input != nil {
				dataset = infernav.GetDataset(v1Refs).Optional().Or("")
			}
		}
	}
	if dataset == "" {
		return 400, fmt.Errorf("infer: dataset is required")
	}

	version := partitions["version"]
	if version == "" {
		version = spec.Version
	}
	if version == "" {
		return 400, fmt.Errorf("infer: version is required in partitions or model spec for %q", spec.ModelId)
	}

	// 1. Resolve SQLite DB bundle for the model
	signCtx := sdkspecz.WithDataset(ctx, dataset)
	db, err := c.dbProvider.OpenDB(signCtx, dataset, spec.ModelId, partitions)
	if err != nil {
		return 500, fmt.Errorf("infer: failed to resolve model database for %q: %w", spec.ModelId, err)
	}
	defer db.Close()

	// 2. Stage 1: Feature generation query ({modelId}-input)
	paramsSchema := refs.Params
	var paramsJSON string
	if paramsSchema != nil {
		paramsJSON = string(jsonz.MustFormat(paramsSchema).Bytes())
	}
	if paramsJSON == "" {
		paramsJSON = "{}"
	}

	inputsJSON, err := sqliteExec(ctx, db, spec.ModelId+"-input", paramsJSON)
	if err != nil {
		return 500, fmt.Errorf("infer: feature generation query failed: %w", err)
	}

	// 3. Stage 2: TensorFlow Model Prediction
	predictCtx := sdkspecz.WithDataset(ctx, dataset)
	modelOutputs, err := c.predictor.Predict(predictCtx, dataset, spec.ModelId, version, partitions, normalizeTensorData(inputsJSON))
	if err != nil {
		return 500, fmt.Errorf("infer: model prediction failed: %w", err)
	}

	// 4. Stage 3: Candidate Hydration query ({modelId}-output)
	limit := infernav.GetLimitFromParams(paramsSchema, 10)

	candidatesJSON, err := sqliteExec(ctx, db, spec.ModelId+"-output", modelOutputs, limit)
	if err != nil {
		return 500, fmt.Errorf("infer: output query failed: %w", err)
	}
	if len(candidatesJSON) == 0 {
		candidatesJSON = []byte("{}")
	}

	recId := uuid.NewString()

	// Populate refs.PreSelect
	if refs.PreSelect != nil {
		if _, err := jsonz.Parse(candidatesJSON, refs.PreSelect); err != nil {
			return 500, fmt.Errorf("infer: failed to populate pre_select schema: %w", err)
		}
		infernav.SetRecId(refs.PreSelect, recId)
	}

	// 5. Stage 4: Business logic callback in-place
	var preSelectData map[string]any
	if err := json.Unmarshal(candidatesJSON, &preSelectData); err != nil {
		return 500, fmt.Errorf("infer: failed to parse candidates: %w", err)
	}
	preSelectData["rec_id"] = recId

	var postSelectData any = make(map[string]any)
	if err := cb(ctx, paramsSchema, preSelectData, &postSelectData); err != nil {
		return 500, fmt.Errorf("infer: callback failed: %w", err)
	}

	postSelectJSON, err := json.Marshal(postSelectData)
	if err != nil {
		return 500, fmt.Errorf("infer: failed to serialize post_select: %w", err)
	}

	if refs.PostSelect != nil {
		if _, err := jsonz.Parse(postSelectJSON, refs.PostSelect); err != nil {
			return 500, fmt.Errorf("infer: failed to populate post_select schema: %w", err)
		}
		infernav.SetRecId(refs.PostSelect, recId)
	}

	// 6. Also populate v1 refs.Output if fn implements v1 for backwards compatibility
	if fnV1, ok := fn.(inferfuncz.InferFunc); ok {
		if v1Refs := fnV1.InferDataRefs(); v1Refs != nil && v1Refs.Output != nil {
			outputEnvelope, err := json.Marshal(map[string]any{
				"rec_id":      recId,
				"post_select": postSelectData,
			})
			if err == nil {
				_, _ = jsonz.Parse(outputEnvelope, v1Refs.Output)
			}
		}
	}

	// 7. Stage 5: Unified v2 telemetry dispatch
	storeId := partitions["store_id"]
	telemetryRecord := map[string]any{
		"id":            uuid.NewString(),
		"rec_id":        recId,
		"dataset":       dataset,
		"store_id":      storeId,
		"model_id":      spec.ModelId,
		"model_version": version,
		"partitions":    partitions,
		"params":        paramsSchema,
		"pre_select":    preSelectData,
		"post_select":   postSelectData,
		"created_at":    time.Now().UTC().Format(time.RFC3339Nano),
	}

	if err := dispatchTelemetryV2(ctx, sink, spec.EventTable, telemetryRecord); err != nil {
		// Suppressed to ensure recommendations are delivered
	}

	return 200, nil
}

func (c *Client) executeV1(ctx context.Context, fn inferfuncz.InferFunc, opts ...ExecuteOption) (int, error) {
	var execOpts ExecuteOptions
	for _, opt := range opts {
		if opt != nil {
			opt(&execOpts)
		}
	}

	sink := c.eventSink
	if execOpts.EventSink != nil {
		sink = execOpts.EventSink
	}

	cb := execOpts.Callback
	if cb == nil {
		cb = DefaultCallback
	}

	spec := fn.InferSpec()
	refs := fn.InferDataRefs()
	if refs == nil || refs.Input == nil {
		return 400, fmt.Errorf("infer: function has no input schema")
	}

	dataset := infernav.GetDataset(refs).Optional().Or("")
	if dataset == "" {
		return 400, fmt.Errorf("infer: dataset is required")
	}

	partitions := infernav.GetPartitions(refs)
	version := partitions["version"]
	if version == "" {
		version = spec.Version
	}
	if version == "" {
		return 400, fmt.Errorf("infer: version is required in partitions or model spec for %q", spec.ModelId)
	}

	// 1. Resolve SQLite DB bundle for the model
	signCtx := sdkspecz.WithDataset(ctx, dataset)
	db, err := c.dbProvider.OpenDB(signCtx, dataset, spec.ModelId, partitions)
	if err != nil {
		return 500, fmt.Errorf("infer: failed to resolve model database for %q: %w", spec.ModelId, err)
	}
	defer db.Close()

	// 2. Stage 1: Feature generation query ({modelId}-input)
	paramsSchema := infernav.GetParams(refs)
	var paramsJSON string
	if paramsSchema != nil {
		paramsJSON = string(jsonz.MustFormat(paramsSchema).Bytes())
	} else {
		paramsJSON = "{}"
	}

	inputTensorsJSON, err := sqliteExec(ctx, db, spec.ModelId+"-input", paramsJSON)
	if err != nil {
		return 500, fmt.Errorf("infer: input query failed: %w", err)
	}
	if len(inputTensorsJSON) == 0 {
		inputTensorsJSON = []byte("{}")
	}

	// 3. Stage 2: ML Model prediction
	inputTensorsStr := normalizeTensorData(inputTensorsJSON)
	predictCtx := sdkspecz.WithDataset(ctx, dataset)
	modelOutputs, err := c.predictor.Predict(predictCtx, dataset, spec.ModelId, version, partitions, inputTensorsStr)
	if err != nil {
		return 500, fmt.Errorf("infer: model prediction failed: %w", err)
	}

	// 4. Stage 3: Candidate retrieval query ({modelId}-output) & rec_id generation
	limit := execOpts.Limit
	if limit <= 0 {
		limit = infernav.GetLimit(refs, 20)
	}

	candidatesJSON, err := sqliteExec(ctx, db, spec.ModelId+"-output", modelOutputs, limit)
	if err != nil {
		return 500, fmt.Errorf("infer: output query failed: %w", err)
	}
	if len(candidatesJSON) == 0 {
		candidatesJSON = []byte("{}")
	}

	recId := uuid.NewString()

	// Populate refs.PreSelect
	if _, err := jsonz.Parse(candidatesJSON, refs.PreSelect); err != nil {
		return 500, fmt.Errorf("infer: failed to populate pre_select schema: %w", err)
	}
	infernav.SetRecId(refs.PreSelect, recId)

	// 5. Stage 4: Business logic callback in-place
	var preSelectData map[string]any
	if err := json.Unmarshal(candidatesJSON, &preSelectData); err != nil {
		return 500, fmt.Errorf("infer: failed to parse candidates: %w", err)
	}
	preSelectData["rec_id"] = recId

	var postSelectData any = make(map[string]any)
	if err := cb(ctx, paramsSchema, preSelectData, &postSelectData); err != nil {
		return 500, fmt.Errorf("infer: callback failed: %w", err)
	}

	postSelectJSON, err := json.Marshal(postSelectData)
	if err != nil {
		return 500, fmt.Errorf("infer: failed to serialize post_select: %w", err)
	}

	if _, err := jsonz.Parse(postSelectJSON, refs.PostSelect); err != nil {
		return 500, fmt.Errorf("infer: failed to populate post_select schema: %w", err)
	}

	// 6. Stage 5: Telemetry dispatch & Output packaging
	outputEnvelope, err := json.Marshal(map[string]any{
		"rec_id":      recId,
		"post_select": postSelectData,
	})
	if err != nil {
		return 500, fmt.Errorf("infer: failed to serialize output envelope: %w", err)
	}

	if _, err := jsonz.Parse(outputEnvelope, refs.Output); err != nil {
		return 500, fmt.Errorf("infer: failed to populate output schema: %w", err)
	}

	// Telemetry emission is non-fatal: failures do not block recommendation delivery
	if err := dispatchTelemetry(ctx, sink, spec.EventApi, TelemetryEvent{
		Dataset:    dataset,
		Partitions: infernav.GetPartitions(refs),
		Params:     paramsSchema,
	}, spec.ModelId, version, refs.PreSelect, refs.PostSelect); err != nil {
		// Suppressed to ensure recommendations are delivered
	}

	return 200, nil
}

func normalizeTensorData(inputsBytes []byte) string {
	inputsStr := string(inputsBytes)
	var rawTensors map[string]any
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
	return inputsStr
}
