package infer

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

// dispatchTelemetry sends both PreSelect and PostSelect telemetry events via the configured sink.
func dispatchTelemetry(ctx context.Context, sink EventSink, eventApi string, baseEvt TelemetryEvent, preSelect, postSelect *schemaz.Schema) error {
	if sink == nil || eventApi == "" || eventApi == "none" {
		return nil
	}

	preEvt := baseEvt
	preEvt.Payload = preSelect
	if err := sink.EmitPreSelect(ctx, eventApi, preEvt); err != nil {
		return fmt.Errorf("infer: failed to emit pre_select telemetry: %w", err)
	}

	postEvt := baseEvt
	postEvt.Payload = postSelect
	if err := sink.EmitPostSelect(ctx, eventApi, postEvt); err != nil {
		return fmt.Errorf("infer: failed to emit post_select telemetry: %w", err)
	}
	return nil
}
