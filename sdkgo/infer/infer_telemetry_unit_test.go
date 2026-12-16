package infer

import (
	"context"
	"errors"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/stretchr/testify/require"
)

func TestUnitInferTelemetry(t *testing.T) {
	ctx := t.Context()

	testTable := laketbnamez.MustParse("relevance-fashion-infer-event-fbt")
	mockPayload := map[string]any{"id": "evt-123", "rec_id": "rec-456"}

	t.Run("Dispatches table event when configured", func(t *testing.T) {
		called := false
		sink := EventSinkFunc{
			OnTableEvent: func(_ context.Context, table laketbnamez.TableName, evt any) error {
				called = true
				require.Equal(t, "relevance-fashion-infer-event-fbt", table.String())
				require.Equal(t, mockPayload, evt)
				return nil
			},
		}

		err := dispatchTelemetry(ctx, sink, testTable, mockPayload)
		require.NoError(t, err)
		require.True(t, called)
	})

	t.Run("Cleanly skips when sink is nil", func(t *testing.T) {
		err := dispatchTelemetry(ctx, nil, testTable, mockPayload)
		require.NoError(t, err)
	})

	t.Run("Cleanly skips when eventTable is empty", func(t *testing.T) {
		called := false
		sink := EventSinkFunc{
			OnTableEvent: func(_ context.Context, _ laketbnamez.TableName, _ any) error {
				called = true
				return nil
			},
		}
		err := dispatchTelemetry(ctx, sink, laketbnamez.TableName{}, mockPayload)
		require.NoError(t, err)
		require.False(t, called)
	})

	t.Run("Sink error propagates from dispatchTelemetry", func(t *testing.T) {
		sinkErr := EventSinkFunc{
			OnTableEvent: func(_ context.Context, _ laketbnamez.TableName, _ any) error {
				return errors.New("network timeout")
			},
		}
		err := dispatchTelemetry(ctx, sinkErr, testTable, mockPayload)
		require.ErrorContains(t, err, "failed to emit telemetry to table")
	})
}
