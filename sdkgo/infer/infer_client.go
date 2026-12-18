package infer

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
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

func schemaToAny(s *schemaz.Schema) any {
	if s == nil {
		return nil
	}
	var res any
	_ = json.Unmarshal(jsonz.MustFormat(s).Bytes(), &res)
	return res
}

// Execute runs an inference workflow function through the pipeline.
func (c *Client) Execute(ctx context.Context, fn inferfuncz.InferFunc, opts ...ExecuteOption) (int, error) {
	if fn == nil {
		panic("infer: fn cannot be nil")
	}

	if c.dbProvider == nil {
		return 500, fmt.Errorf("infer: DBProvider is not configured")
	}
	if c.predictor == nil {
		return 500, fmt.Errorf("infer: ModelPredictor is not configured")
	}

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

	if spec.ModelId == "" {
		return 400, fmt.Errorf("infer: model_id is required")
	}

	// 1. Resolve Partitions & Dataset
	partitions := infernav.GetPartitionsFromSchema(refs.Partitions)
	if partitions == nil {
		partitions = make(map[string]string)
	}

	dataset := sdkspecz.DatasetFromContext(ctx)
	if dataset == "" {
		dataset = infernav.GetDataset(refs).Optional().Or("")
	}
	if dataset == "" {
		return 400, fmt.Errorf("infer: dataset is required")
	}

	version := partitions["version"]
	if version == "" {
		version = spec.Version
	}
	if version == "" {
		return 400, fmt.Errorf("infer: model version is required")
	}

	storeId := partitions["store_id"]
	recId := uuid.NewString()
	createdAt := time.Now().UTC().Format(time.RFC3339Nano)
	var preSelectCreatedAt string
	var postSelectCreatedAt string

	emitTelemetry := func(execErr error) {
		finishedAt := time.Now().UTC().Format(time.RFC3339Nano)

		preSelectObj := schemaToAny(refs.PreSelect)
		if pMap, ok := preSelectObj.(map[string]any); ok && pMap != nil {
			if preSelectCreatedAt != "" {
				pMap["created_at"] = preSelectCreatedAt
			}
			preSelectObj = pMap
		}

		postSelectObj := schemaToAny(refs.PostSelect)
		if pMap, ok := postSelectObj.(map[string]any); ok && pMap != nil {
			if postSelectCreatedAt != "" {
				pMap["created_at"] = postSelectCreatedAt
			}
			postSelectObj = pMap
		}

		telemetryRecord := map[string]any{
			"id":            uuid.NewString(),
			"rec_id":        recId,
			"dataset":       dataset,
			"store_id":      storeId,
			"model_id":      spec.ModelId,
			"model_version": version,
			"partitions":    schemaToAny(refs.Partitions),
			"params":        schemaToAny(refs.Params),
			"pre_select":    preSelectObj,
			"post_select":   postSelectObj,
			"created_at":    createdAt,
			"finished_at":   finishedAt,
		}

		if execErr != nil {
			telemetryRecord["error"] = map[string]any{
				"message": execErr.Error(),
			}
		}

		_ = dispatchTelemetry(ctx, sink, spec.EventTable, telemetryRecord)
	}

	// Resolve local bundle SQLite database
	db, err := c.dbProvider.OpenDB(ctx, dataset, spec.ModelId, partitions)
	if err != nil {
		execErr := fmt.Errorf("infer: failed to resolve SQLite db: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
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
		execErr := fmt.Errorf("infer: feature generation query failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	// 3. Stage 2: TensorFlow Model Prediction
	predictCtx := sdkspecz.WithDataset(ctx, dataset)
	modelOutputs, err := c.predictor.Predict(predictCtx, dataset, spec.ModelId, version, partitions, normalizeTensorData(inputsJSON))
	if err != nil {
		execErr := fmt.Errorf("infer: model prediction failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	// 4. Stage 3: Candidate Hydration query ({modelId}-output)
	maxResults := execOpts.MaxResults
	if maxResults <= 0 {
		maxResults = infernav.GetMaxResultsFromParams(paramsSchema, 20)
	}

	candidatesJSON, err := sqliteExec(ctx, db, spec.ModelId+"-output", modelOutputs, maxResults)
	if err != nil {
		execErr := fmt.Errorf("infer: output query failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}
	if len(candidatesJSON) == 0 {
		candidatesJSON = []byte("{}")
	}

	preSelectCreatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	// Populate refs.PreSelect
	if refs.PreSelect != nil {
		if _, err := jsonz.Parse(candidatesJSON, refs.PreSelect); err != nil {
			execErr := fmt.Errorf("infer: failed to populate pre_select schema: %w", err)
			emitTelemetry(execErr)
			return 500, execErr
		}
		infernav.SetRecId(refs.PreSelect, recId)
		infernav.SetCreatedAt(refs.PreSelect, preSelectCreatedAt)
	}

	// 5. Stage 4: Business logic callback in-place
	var preSelectData map[string]any
	if err := json.Unmarshal(candidatesJSON, &preSelectData); err != nil {
		execErr := fmt.Errorf("infer: failed to parse candidates: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}
	preSelectData["rec_id"] = recId
	preSelectData["created_at"] = preSelectCreatedAt

	var postSelectData any = make(map[string]any)
	if err := cb(ctx, paramsSchema, preSelectData, &postSelectData); err != nil {
		execErr := fmt.Errorf("infer: callback failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	postSelectCreatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	postSelectJSON, err := json.Marshal(postSelectData)
	if err != nil {
		execErr := fmt.Errorf("infer: failed to serialize post_select: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	// Populate refs.PostSelect
	if refs.PostSelect != nil {
		if _, err := jsonz.Parse(postSelectJSON, refs.PostSelect); err != nil {
			execErr := fmt.Errorf("infer: failed to populate post_select schema: %w", err)
			emitTelemetry(execErr)
			return 500, execErr
		}
		infernav.SetRecId(refs.PostSelect, recId)
		infernav.SetCreatedAt(refs.PostSelect, postSelectCreatedAt)
	}

	// 6. Telemetry emission (success)
	emitTelemetry(nil)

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
