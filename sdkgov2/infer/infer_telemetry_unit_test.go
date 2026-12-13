package infer

import (
	"context"
	"errors"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/stretchr/testify/require"
)

func TestUnitInferTelemetry(t *testing.T) {
	ctx := t.Context()

	preSchema := &schemaz.Schema{}
	postSchema := &schemaz.Schema{}

	baseEvt := TelemetryEvent{
		Dataset:      "test_ds",
		ModelId:      "model_1",
		ModelVersion: "v1",
		RecId:        "rec_100",
	}

	t.Run("Dispatches both pre and post events when configured", func(t *testing.T) {
		preCalled := false
		postCalled := false

		sink := EventSinkFunc{
			OnPreSelect: func(ctx context.Context, eventApi string, evt TelemetryEvent) error {
				preCalled = true
				require.Equal(t, "ingest_api", eventApi)
				require.Equal(t, "rec_100", evt.RecId)
				require.Equal(t, preSchema, evt.Payload)
				return nil
			},
			OnPostSelect: func(ctx context.Context, eventApi string, evt TelemetryEvent) error {
				postCalled = true
				require.Equal(t, "ingest_api", eventApi)
				require.Equal(t, "rec_100", evt.RecId)
				require.Equal(t, postSchema, evt.Payload)
				return nil
			},
		}

		err := dispatchTelemetry(ctx, sink, "ingest_api", baseEvt, preSchema, postSchema)
		require.NoError(t, err)
		require.True(t, preCalled)
		require.True(t, postCalled)
	})

	t.Run("Cleanly skips when sink is nil", func(t *testing.T) {
		err := dispatchTelemetry(ctx, nil, "ingest_api", baseEvt, preSchema, postSchema)
		require.NoError(t, err)
	})

	t.Run("Cleanly skips when eventApi is empty", func(t *testing.T) {
		called := false
		sink := EventSinkFunc{
			OnPreSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				called = true
				return nil
			},
		}
		err := dispatchTelemetry(ctx, sink, "", baseEvt, preSchema, postSchema)
		require.NoError(t, err)
		require.False(t, called)
	})

	t.Run("Cleanly skips when eventApi is none", func(t *testing.T) {
		called := false
		sink := EventSinkFunc{
			OnPreSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				called = true
				return nil
			},
		}
		err := dispatchTelemetry(ctx, sink, "none", baseEvt, preSchema, postSchema)
		require.NoError(t, err)
		require.False(t, called)
	})

	t.Run("Sink error propagates from dispatchTelemetry", func(t *testing.T) {
		sinkPreErr := EventSinkFunc{
			OnPreSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				return errors.New("network timeout")
			},
		}
		err := dispatchTelemetry(ctx, sinkPreErr, "ingest_api", baseEvt, preSchema, postSchema)
		require.ErrorContains(t, err, "failed to emit pre_select telemetry")

		sinkPostErr := EventSinkFunc{
			OnPostSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				return errors.New("500 internal server error")
			},
		}
		err = dispatchTelemetry(ctx, sinkPostErr, "ingest_api", baseEvt, preSchema, postSchema)
		require.ErrorContains(t, err, "failed to emit post_select telemetry")
	})
}
