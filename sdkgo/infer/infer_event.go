package infer

import (
	"context"
	"encoding/json"
	"reflect"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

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
			"payload": map[string]any{
				"data": []any{evtMap},
			},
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
