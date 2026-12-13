package infer

import (
	"context"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

// emitPreSelect sends the pre-select prediction telemetry event via the configured sink.
// Telemetry emission is skipped cleanly if sink is nil or eventApi is empty or "none".
func emitPreSelect(ctx context.Context, sink EventSink, eventApi string, evt TelemetryEvent) error {
	if sink == nil || eventApi == "" || eventApi == "none" {
		return nil
	}
	return sink.EmitPreSelect(ctx, eventApi, evt)
}

// emitPostSelect sends the post-select impression telemetry event via the configured sink.
// Telemetry emission is skipped cleanly if sink is nil or eventApi is empty or "none".
func emitPostSelect(ctx context.Context, sink EventSink, eventApi string, evt TelemetryEvent) error {
	if sink == nil || eventApi == "" || eventApi == "none" {
		return nil
	}
	return sink.EmitPostSelect(ctx, eventApi, evt)
}

// dispatchTelemetry sends both PreSelect and PostSelect telemetry events via the configured sink.
// Telemetry emission failures are non-fatal to ensure recommendation delivery is never blocked.
func dispatchTelemetry(ctx context.Context, sink EventSink, eventApi string, baseEvt TelemetryEvent, preSelect, postSelect *schemaz.Schema) {
	if sink == nil || eventApi == "" || eventApi == "none" {
		return
	}

	preEvt := baseEvt
	preEvt.Payload = preSelect
	_ = emitPreSelect(ctx, sink, eventApi, preEvt)

	postEvt := baseEvt
	postEvt.Payload = postSelect
	_ = emitPostSelect(ctx, sink, eventApi, postEvt)
}
