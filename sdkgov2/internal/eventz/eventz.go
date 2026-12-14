package eventz

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/sdkgov2/infer"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Doer abstracts the execution of an API request.
type Doer interface {
	Do(ctx context.Context, api apiz.Api) (int, error)
}

// Emitter encapsulates generic telemetry event emission for machine learning pipelines.
type Emitter struct {
	doer Doer
}

// NewEmitter creates a new telemetry Emitter.
func NewEmitter(doer Doer) *Emitter {
	return &Emitter{
		doer: doer,
	}
}

// EmitPreSelect sends a pre-select telemetry event to the target eventApi.
func (e *Emitter) EmitPreSelect(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	return e.Emit(ctx, eventApi, evt, "infer_pre_select")
}

// EmitPostSelect sends a post-select telemetry event to the target eventApi.
func (e *Emitter) EmitPostSelect(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	return e.Emit(ctx, eventApi, evt, "infer_post_select")
}

// Emit serializes and sends a generic telemetry event envelope to the target event API.
func (e *Emitter) Emit(ctx context.Context, eventApi string, evt infer.TelemetryEvent, kind string) error {
	if eventApi == "" || eventApi == "none" || e.doer == nil {
		return nil
	}

	apiInstance, err := sdkspecz.NewApi(eventApi)
	if err != nil {
		return fmt.Errorf("eventz: unrecognized inference telemetry event api %q: %w", eventApi, err)
	}

	evtMap := map[string]any{
		"id":         uuid.NewString(),
		"created_at": time.Now().UTC().Format(time.RFC3339Nano),
		kind: map[string]any{
			"model": map[string]any{
				"id":      evt.ModelId,
				"version": evt.ModelVersion,
			},
			"payload": evt.Payload,
		},
	}
	if evt.Partitions != nil {
		evtMap["partitions"] = evt.Partitions
	}
	if evt.Params != nil {
		evtMap["params"] = evt.Params
	}

	envelope := map[string]any{
		"req": map[string]any{
			"params": map[string]any{
				"dataset": evt.Dataset,
			},
			"payload": map[string]any{
				"data": []any{evtMap},
			},
		},
	}

	envelopeBytes, err := json.Marshal(envelope)
	if err != nil {
		return fmt.Errorf("eventz: failed to marshal telemetry envelope: %w", err)
	}

	if err := json.Unmarshal(envelopeBytes, apiInstance); err != nil {
		return fmt.Errorf("eventz: failed to unmarshal telemetry into api instance %T: %w", apiInstance, err)
	}

	_, err = e.doer.Do(ctx, apiInstance)
	return err
}
