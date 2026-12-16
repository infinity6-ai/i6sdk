package eventz_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapistreamevent"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/eventz"
	"github.com/stretchr/testify/require"
)

type mockDoer struct {
	called bool
	api    apiz.Api
	err    error
}

func (m *mockDoer) Do(_ context.Context, api apiz.Api) (int, error) {
	m.called = true
	m.api = api
	return 200, m.err
}

func TestUnitEventzEmitter(t *testing.T) {
	t.Run("EmitPreSelect sends pre-select event to target API", func(t *testing.T) {
		doer := &mockDoer{}
		emitter := eventz.NewEmitter(doer)

		err := emitter.EmitPreSelect(t.Context(), "ingest-stream-relevance-fashion-event", infer.TelemetryEvent{
			Dataset:    "fashion-test",
			Id:         "ev_test_1",
			CreatedAt:  "2026-12-14T12:00:00Z",
			Partitions: map[string]string{"store_id": "store_123"},
			InferPreSelect: &infer.TelemetryInfer{
				Model: infer.TelemetryModel{
					Id:      "model-test",
					Version: "v1",
				},
			},
		})
		require.NoError(t, err)
		require.True(t, doer.called)
		require.NotNil(t, doer.api)
		require.Equal(t, "ingest-stream-relevance-fashion-event", doer.api.ApiSpec().Id)

		streamApi, ok := doer.api.(*ingestzapistreamevent.Api)
		require.True(t, ok)
		require.NotNil(t, streamApi.Req)
		require.NotNil(t, streamApi.Req.Payload)
		require.Len(t, streamApi.Req.Payload.Data, 1)
		require.NotNil(t, streamApi.Req.Payload.Data[0].StoreId)
		require.Equal(t, "store_123", *streamApi.Req.Payload.Data[0].StoreId)
	})

	t.Run("EmitPostSelect sends post-select event to target API", func(t *testing.T) {
		doer := &mockDoer{}
		emitter := eventz.NewEmitter(doer)

		err := emitter.EmitPostSelect(t.Context(), "ingest-stream-relevance-fashion-event", infer.TelemetryEvent{
			Dataset:   "fashion-test",
			Id:        "ev_test_2",
			CreatedAt: "2026-12-14T12:00:00Z",
			InferPostSelect: &infer.TelemetryInfer{
				Model: infer.TelemetryModel{
					Id:      "model-test",
					Version: "v1",
				},
			},
		})
		require.NoError(t, err)
		require.True(t, doer.called)
		require.NotNil(t, doer.api)
	})

	t.Run("No-op when eventApi is empty or none", func(t *testing.T) {
		doer := &mockDoer{}
		emitter := eventz.NewEmitter(doer)

		err := emitter.EmitPreSelect(t.Context(), "", infer.TelemetryEvent{})
		require.NoError(t, err)
		require.False(t, doer.called)

		err = emitter.EmitPostSelect(t.Context(), "none", infer.TelemetryEvent{})
		require.NoError(t, err)
		require.False(t, doer.called)
	})

	t.Run("Returns error when eventApi is unrecognized", func(t *testing.T) {
		doer := &mockDoer{}
		emitter := eventz.NewEmitter(doer)

		err := emitter.EmitPreSelect(t.Context(), "unknown-api-id", infer.TelemetryEvent{})
		require.Error(t, err)
		require.Contains(t, err.Error(), "unrecognized inference telemetry event api")
		require.False(t, doer.called)
	})
}
