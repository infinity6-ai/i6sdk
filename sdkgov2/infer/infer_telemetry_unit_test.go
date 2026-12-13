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

		dispatchTelemetry(ctx, sink, "ingest_api", baseEvt, preSchema, postSchema)
		require.True(t, preCalled)
		require.True(t, postCalled)
	})

	t.Run("Cleanly skips when sink is nil", func(t *testing.T) {
		require.NotPanics(t, func() {
			dispatchTelemetry(ctx, nil, "ingest_api", baseEvt, preSchema, postSchema)
		})
	})

	t.Run("Cleanly skips when eventApi is empty", func(t *testing.T) {
		called := false
		sink := EventSinkFunc{
			OnPreSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				called = true
				return nil
			},
		}
		dispatchTelemetry(ctx, sink, "", baseEvt, preSchema, postSchema)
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
		dispatchTelemetry(ctx, sink, "none", baseEvt, preSchema, postSchema)
		require.False(t, called)
	})

	t.Run("Sink error is non-fatal in dispatchTelemetry", func(t *testing.T) {
		sink := EventSinkFunc{
			OnPreSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				return errors.New("network timeout")
			},
			OnPostSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				return errors.New("500 internal server error")
			},
		}

		require.NotPanics(t, func() {
			dispatchTelemetry(ctx, sink, "ingest_api", baseEvt, preSchema, postSchema)
		})
	})

	t.Run("Individual emitPreSelect and emitPostSelect return errors", func(t *testing.T) {
		sink := EventSinkFunc{
			OnPreSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				return errors.New("pre error")
			},
			OnPostSelect: func(_ context.Context, _ string, _ TelemetryEvent) error {
				return errors.New("post error")
			},
		}

		err := emitPreSelect(ctx, sink, "ingest_api", baseEvt)
		require.EqualError(t, err, "pre error")

		err = emitPostSelect(ctx, sink, "ingest_api", baseEvt)
		require.EqualError(t, err, "post error")
	})
}
