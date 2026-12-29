package infer

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// dispatchTelemetry sends a single unified telemetry event record to the target event table stream.
func dispatchTelemetry(ctx context.Context, sink EventSink, eventTable laketbnamez.TableName, evt any) error {
	tableName := eventTable.Optional().Or("")
	if sink == nil || tableName == "" {
		return nil
	}
	if err := sink.EmitTableEvent(ctx, eventTable, evt); err != nil {
		return fmt.Errorf("infer: failed to emit telemetry to table %q: %w", tableName, err)
	}
	return nil
}
