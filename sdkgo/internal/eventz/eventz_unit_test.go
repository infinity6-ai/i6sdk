package eventz_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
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
	t.Run("EmitTableEvent sends table event to TableStreamApi", func(t *testing.T) {
		doer := &mockDoer{}
		emitter := eventz.NewEmitter(doer)

		targetTable := laketbnamez.MustParse("relevance-fashion-infer-event-fbt")
		err := emitter.EmitTableEvent(t.Context(), targetTable, map[string]any{
			"id":       "evt_1",
			"dataset":  "fashion-test",
			"store_id": "store_123",
		})
		require.NoError(t, err)
		require.True(t, doer.called)
		require.NotNil(t, doer.api)

		streamApi, ok := doer.api.(*eventz.TableStreamApi)
		require.True(t, ok)
		require.Equal(t, "relevance-fashion-infer-event-fbt", streamApi.TableName)
		require.NotNil(t, streamApi.Req)
		require.Equal(t, "fashion-test", streamApi.Req.Params.Dataset)
		require.Len(t, streamApi.Req.Payload.Data, 1)
	})

	t.Run("No-op when eventTable is empty", func(t *testing.T) {
		doer := &mockDoer{}
		emitter := eventz.NewEmitter(doer)

		err := emitter.EmitTableEvent(t.Context(), laketbnamez.TableName{}, map[string]any{"id": "evt_1"})
		require.NoError(t, err)
		require.False(t, doer.called)
	})
}
