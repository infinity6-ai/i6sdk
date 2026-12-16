package eventz

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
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
	return e.Emit(ctx, eventApi, evt)
}

// EmitPostSelect sends a post-select telemetry event to the target eventApi.
func (e *Emitter) EmitPostSelect(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	return e.Emit(ctx, eventApi, evt)
}

// Emit serializes and sends a generic telemetry event envelope to the target event API.
func (e *Emitter) Emit(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	if eventApi == "" || eventApi == "none" || e.doer == nil {
		return nil
	}

	apiInstance, err := sdkspecz.NewApi(eventApi)
	if err != nil {
		return fmt.Errorf("eventz: unrecognized inference telemetry event api %q: %w", eventApi, err)
	}

	data := map[string]any{}
	if _, err := jsonz.Copy(evt, &data); err != nil {
		return fmt.Errorf("eventz: telemetry event parsing error [%q]: %w", eventApi, err)
	}
	for k, v := range evt.Partitions {
		data[k] = v
	}
	delete(data, "partitions")

	envelope := map[string]any{
		"req": map[string]any{
			"params": map[string]any{
				"dataset": evt.Dataset,
			},
			"payload": map[string]any{
				"data": []any{data},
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
