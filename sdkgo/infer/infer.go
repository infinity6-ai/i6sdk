package infer

import (
	"context"
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelmetadata"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzmetadata"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/sqlitez"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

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

// SelectOptions configures result selection and telemetry tracking.
type SelectOptions struct {
	Dataset       string
	ModelName     string
	ModelVersion  string
	SessionId     string
	UserId        string
	RecId         string
	EventApi      string
	Partitions    map[string]string
	Req           any
	Results       any
	SelectResults func(req any, results any) any
}

// Options configures the Infer client runner.
type Options struct {
	Apis       *sdkspecz.SdkApis
	Downloader *fszcache.Downloader
}

// Client coordinates local candidate generation, remote model prediction, and hydration.
type Client struct {
	apis       *sdkspecz.SdkApis
	downloader *fszcache.Downloader
}

// New creates a new Infer Client.
func New(opts Options) *Client {
	return &Client{
		apis:       opts.Apis,
		downloader: opts.Downloader,
	}
}

// Downloader returns the underlying Downloader.
func (c *Client) Downloader() *fszcache.Downloader {
	return c.downloader
}

// DefaultSelectResults returns the raw inference query results as-is without modification.
func DefaultSelectResults(_ any, results any) any {
	return results
}

// ResolveSqliteUrl resolves the presigned download URL for the model's sqlite.bin file.
func (c *Client) ResolveSqliteUrl(ctx context.Context, opts QueryOptions) (string, error) {
	if opts.SqliteUrl != "" {
		return opts.SqliteUrl, nil
	}

	if opts.Dataset == "" {
		return "", fmt.Errorf("infer: dataset is required to resolve sqlite url")
	}
	if opts.ModelName == "" {
		return "", fmt.Errorf("infer: model_name is required to resolve sqlite url")
	}

	if c.apis == nil {
		return "", fmt.Errorf("infer: cannot resolve model sqlite url: apis client not wired")
	}

	var ds lakedsz.Dataset
	if err := checked.Set(&ds, opts.Dataset); err != nil {
		return "", fmt.Errorf("infer: invalid dataset %q: %w", opts.Dataset, err)
	}

	modelVer := ""
	if opts.Partitions != nil {
		modelVer = opts.Partitions["version"]
	}

	api := &dszapimodelget.Api{
		Req: &dszapimodelget.Req{
			Params: &dszapimodelget.ReqParams{
				Dataset:   ds,
				ModelName: opts.ModelName,
			},
			Payload: &dszapimodelget.ReqPayload{
				ModelVersion:   modelVer,
				ModelPartitions: opts.Partitions,
			},
		},
	}

	status, err := c.apis.Dataset().ModelGet(ctx, api)
	if err != nil || status < 200 || status >= 300 || api.Resp == nil || api.Resp.Payload == nil {
		return "", fmt.Errorf("infer: failed to get model metadata for %s (status %d): %w", opts.ModelName, status, err)
	}

	for _, file := range api.Resp.Payload.Urls {
		if file.Name == "sqlite.bin" && file.Url != "" {
			return file.Url, nil
		}
	}

	return "", fmt.Errorf("infer: model %s has no sqlite.bin file available in metadata", opts.ModelName)
}

// Update preloads or revalidates the model SQLite bundle in the local cache.
func (c *Client) Update(ctx context.Context, opts QueryOptions) (string, error) {
	if opts.ModelName == "" {
		return "", fmt.Errorf("infer: model_name is required")
	}

	pkey := dash.PartitionsKey(opts.Partitions)
	cacheName := fmt.Sprintf("infer-%s-%s-sqlite", opts.ModelName, pkey)

	sqliteUrl, err := c.ResolveSqliteUrl(ctx, opts)
	if err != nil {
		return "", err
	}

	return c.downloader.Update(ctx, cacheName, sqliteUrl, 300.0)
}

// Run executes the 3-step inference pipeline:
// Step 1: Local SQLite query 'model-{name}-input' generates candidate tensors.
// Step 2: Server-side TfzModelPredict evaluates candidates.
// Step 3: Local SQLite query 'model-{name}-output' hydrates and ranks results.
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
	queryInput := fmt.Sprintf("model-%s-input", opts.ModelName)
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
	queryOutput := fmt.Sprintf("model-%s-output", opts.ModelName)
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

// SelectResults applies recommendation selection, dispatches recshow telemetry, and returns final recommendations.
func (c *Client) SelectResults(ctx context.Context, opts SelectOptions) (any, error) {
	if opts.RecId == "" {
		return nil, fmt.Errorf("infer: rec_id is required")
	}
	if opts.SessionId == "" || opts.UserId == "" {
		return nil, fmt.Errorf("infer: session_id and user_id are required")
	}
	if opts.EventApi == "" {
		return nil, fmt.Errorf("infer: event_api is required")
	}

	callback := opts.SelectResults
	if callback == nil {
		callback = DefaultSelectResults
	}

	selected := callback(opts.Req, opts.Results)
	if selected == nil {
		return nil, fmt.Errorf("infer: select_results must return a value")
	}

	storeId := ""
	if opts.Partitions != nil {
		storeId = opts.Partitions["store_id"]
	}

	modelVersion := opts.ModelVersion
	if modelVersion == "" && opts.Partitions != nil {
		modelVersion = opts.Partitions["version"]
	}

	c.sendRecEvent(
		ctx,
		opts.Dataset,
		opts.ModelName,
		modelVersion,
		storeId,
		opts.SessionId,
		opts.UserId,
		opts.RecId,
		"recshow",
		selected,
		opts.EventApi,
	)

	return selected, nil
}

// Execute runs an inference workflow function through the 3-step pipeline.
func (c *Client) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	switch f := fn.(type) {
	case *inferzmetadata.Func:
		return c.executeMetadata(ctx, f)
	case *inferzrun.Func:
		return c.executeRun(ctx, f)
	default:
		return c.executeGeneric(ctx, fn)
	}
}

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
	status, err := c.apis.Tf().ModelMetadata(ctx, metaApi)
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

func (c *Client) sendRecEvent(
	ctx context.Context,
	dataset string,
	modelName string,
	modelVersion string,
	storeId string,
	sessionId string,
	userId string,
	recId string,
	kind string,
	payload any,
	eventApi string,
) {
	if eventApi == "" || eventApi == "none" || c.apis == nil || c.apis.Invoker == nil {
		return
	}

	// 1. Resolve target event API dynamically from the sdkspecz collection
	targetApi, ok := sdkspecz.FindApi(eventApi)
	if !ok {
		// Try case/format normalization if needed
		for _, a := range sdkspecz.Apis() {
			if strings.EqualFold(strings.ReplaceAll(a.ApiSpec().Id, "-", ""), strings.ReplaceAll(eventApi, "-", "")) {
				targetApi = a
				ok = true
				break
			}
		}
	}
	if !ok || targetApi == nil {
		logger.Error(ctx, "unrecognized inference telemetry event api", map[string]any{
			"event_api": eventApi,
			"model":     modelName,
			"kind":      kind,
		})
		return
	}

	// 2. Instantiate a fresh instance of the target API struct via reflection
	apiType := reflect.TypeOf(targetApi)
	if apiType.Kind() == reflect.Ptr {
		apiType = apiType.Elem()
	}
	apiInstance, ok := reflect.New(apiType).Interface().(apiz.Api)
	if !ok {
		logger.Error(ctx, "failed to instantiate telemetry api struct", map[string]any{
			"event_api": eventApi,
			"model":     modelName,
		})
		return
	}

	// 3. Construct the generic event envelope
	rawPayload, err := json.Marshal(payload)
	if err != nil {
		logger.Error(ctx, "failed to marshal telemetry payload", map[string]any{
			"error":     err.Error(),
			"event_api": eventApi,
			"model":     modelName,
			"kind":      kind,
		})
		return
	}

	evtMap := map[string]any{
		"id":         uuid.NewString(),
		"store_id":   storeId,
		"session_id": sessionId,
		"created_at": time.Now().UTC().Format(time.RFC3339Nano),
		kind: map[string]any{
			"rec_id":        recId,
			"model_id":      modelName,
			"model_version": modelVersion,
			"payload":       string(rawPayload),
		},
	}
	if userId != "" {
		evtMap["user_id"] = userId
	}

	envelope := map[string]any{
		"req": map[string]any{
			"params": map[string]any{
				"dataset": dataset,
			},
			"payload": evtMap,
		},
	}

	envelopeBytes, err := json.Marshal(envelope)
	if err != nil {
		logger.Error(ctx, "failed to marshal telemetry envelope", map[string]any{
			"error":     err.Error(),
			"event_api": eventApi,
			"model":     modelName,
			"kind":      kind,
		})
		return
	}

	if err := json.Unmarshal(envelopeBytes, apiInstance); err != nil {
		logger.Error(ctx, "failed to unmarshal telemetry event into api instance", map[string]any{
			"error":     err.Error(),
			"event_api": eventApi,
			"model":     modelName,
			"kind":      kind,
		})
		return
	}

	// 4. Dispatch through the generic SdkApis.Invoker!
	if _, err := c.apis.Invoker(ctx, apiInstance); err != nil {
		logger.Error(ctx, "failed to send inference telemetry event", map[string]any{
			"error":     err.Error(),
			"event_api": eventApi,
			"model":     modelName,
			"kind":      kind,
			"dataset":   dataset,
		})
	}
}
