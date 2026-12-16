package infer

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
)

// dispatchTelemetry sends both PreSelect and PostSelect telemetry events via the configured sink.
func dispatchTelemetry(ctx context.Context, sink EventSink, eventApi string, baseEvt TelemetryEvent, modelId, modelVersion string, preSelect, postSelect any) error {
	if sink == nil || eventApi == "" || eventApi == "none" {
		return nil
	}

	model := TelemetryModel{
		Id:      modelId,
		Version: modelVersion,
	}

	preEvt := baseEvt
	preEvt.Id = uuid.NewString()
	preEvt.CreatedAt = time.Now().UTC().Format(time.RFC3339Nano)
	preEvt.InferPreSelect = &TelemetryInfer{
		Model:   model,
		Payload: preSelect,
	}
	if err := sink.EmitPreSelect(ctx, eventApi, preEvt); err != nil {
		return fmt.Errorf("infer: failed to emit pre_select telemetry: %w", err)
	}

	postEvt := baseEvt
	postEvt.Id = uuid.NewString()
	postEvt.CreatedAt = time.Now().UTC().Format(time.RFC3339Nano)
	postEvt.InferPostSelect = &TelemetryInfer{
		Model:   model,
		Payload: postSelect,
	}
	if err := sink.EmitPostSelect(ctx, eventApi, postEvt); err != nil {
		return fmt.Errorf("infer: failed to emit post_select telemetry: %w", err)
	}
	return nil
}

// dispatchTelemetryV2 sends a single unified telemetry event record to the target event table stream.
func dispatchTelemetryV2(ctx context.Context, sink EventSink, eventTable laketbnamez.TableName, evt any) error {
	if sink == nil || eventTable.String() == "" {
		return nil
	}
	if err := sink.EmitTableEvent(ctx, eventTable, evt); err != nil {
		return fmt.Errorf("infer: failed to emit v2 telemetry to table %q: %w", eventTable.String(), err)
	}
	return nil
}
