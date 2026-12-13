package infer_test

import (
	"context"
	"database/sql"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkgov2/infer"
	"github.com/infinity6-ai/i6sdk/sdkgov2/infer/internal/infernav"
	"github.com/stretchr/testify/require"
)

func TestUnitInferOptionsAdapters(t *testing.T) {
	ctx := context.Background()

	t.Run("DBProviderFunc adapts function", func(t *testing.T) {
		called := false
		var provider infer.DBProvider = infer.DBProviderFunc(func(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error) {
			called = true
			require.Equal(t, "ds1", dataset)
			require.Equal(t, "m1", modelId)
			require.Equal(t, "store_a", partitions["store_id"])
			return nil, nil
		})

		db, err := provider.GetDB(ctx, "ds1", "m1", map[string]string{"store_id": "store_a"})
		require.NoError(t, err)
		require.Nil(t, db)
		require.True(t, called)
	})

	t.Run("PredictorFunc adapts function", func(t *testing.T) {
		called := false
		var predictor infer.ModelPredictor = infer.PredictorFunc(func(ctx context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (string, error) {
			called = true
			require.Equal(t, "ds1", dataset)
			require.Equal(t, "m1", modelId)
			require.Equal(t, "v1", version)
			require.Equal(t, `{"tensors":[]}`, inputs)
			return `{"outputs":[0.9]}`, nil
		})

		out, err := predictor.Predict(ctx, "ds1", "m1", "v1", nil, `{"tensors":[]}`)
		require.NoError(t, err)
		require.Equal(t, `{"outputs":[0.9]}`, out)
		require.True(t, called)
	})

	t.Run("EventSinkFunc adapts callbacks with TelemetryEvent", func(t *testing.T) {
		preCalled := false
		postCalled := false

		sink := infer.EventSinkFunc{
			OnPreSelect: func(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
				preCalled = true
				require.Equal(t, "api_pre", eventApi)
				require.Equal(t, "rec_1", evt.RecId)
				return nil
			},
			OnPostSelect: func(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
				postCalled = true
				require.Equal(t, "api_post", eventApi)
				require.Equal(t, "rec_1", evt.RecId)
				return nil
			},
		}

		err := sink.EmitPreSelect(ctx, "api_pre", infer.TelemetryEvent{RecId: "rec_1"})
		require.NoError(t, err)
		require.True(t, preCalled)

		err = sink.EmitPostSelect(ctx, "api_post", infer.TelemetryEvent{RecId: "rec_1"})
		require.NoError(t, err)
		require.True(t, postCalled)
	})

	t.Run("TelemetryEvent byte serialization helpers", func(t *testing.T) {
		storeId := "store_10"
		evt := infer.TelemetryEvent{
			Partitions: &schemaz.Schema{
				Object: func(_ bool) map[string]*schemaz.Schema {
					return map[string]*schemaz.Schema{
						"store_id": {Field: func() any { return &storeId }},
					}
				},
			},
		}
		require.Contains(t, string(evt.PartitionsBytes()), "store_10")
		require.Nil(t, evt.ParamsBytes())
		require.Nil(t, evt.PayloadBytes())
	})
}

func TestUnitInferExecuteOptions(t *testing.T) {
	t.Run("Options applied correctly", func(t *testing.T) {
		var opts infer.ExecuteOptions
		customCb := func(ctx context.Context, params any, preSelect any) (any, error) {
			return nil, nil
		}
		mockSink := infer.EventSinkFunc{}

		infer.WithLimit(42)(&opts)
		infer.WithCallback(customCb)(&opts)
		infer.WithEventSink(mockSink)(&opts)

		require.Equal(t, 42, opts.Limit)
		require.NotNil(t, opts.Callback)
		require.NotNil(t, opts.EventSink)
	})
}

func TestUnitDefaultCallback(t *testing.T) {
	ctx := context.Background()

	t.Run("Passes through PreSelectInfo candidates", func(t *testing.T) {
		info := infernav.PreSelectInfo{
			RecId: "rec_123",
			Candidates: []infernav.Candidate{
				{SkuId: "sku_1", Score: 0.95},
				{SkuId: "sku_2", Score: 0.85},
			},
		}

		res, err := infer.DefaultCallback(ctx, nil, info)
		require.NoError(t, err)

		m, ok := res.(map[string]any)
		require.True(t, ok)

		selected, ok := m["selected_skus"].([]infernav.Candidate)
		require.True(t, ok)
		require.Len(t, selected, 2)
		require.Equal(t, "sku_1", selected[0].SkuId)
		require.Equal(t, 0.95, selected[0].Score)

		unavail, ok := m["unavailable_sku_ids"].([]string)
		require.True(t, ok)
		require.Empty(t, unavail)
	})

	t.Run("Passes through PreSelectInfo pointer", func(t *testing.T) {
		info := &infernav.PreSelectInfo{
			RecId: "rec_123",
			Candidates: []infernav.Candidate{
				{SkuId: "sku_3", Score: 0.77},
			},
		}

		res, err := infer.DefaultCallback(ctx, nil, info)
		require.NoError(t, err)

		m, ok := res.(map[string]any)
		require.True(t, ok)

		selected, ok := m["selected_skus"].([]infernav.Candidate)
		require.True(t, ok)
		require.Len(t, selected, 1)
		require.Equal(t, "sku_3", selected[0].SkuId)
	})

	t.Run("Passes through raw map candidates", func(t *testing.T) {
		raw := map[string]any{
			"candidates": []any{
				map[string]any{
					"sku_id": "sku_map",
					"score":  0.65,
				},
			},
		}

		res, err := infer.DefaultCallback(ctx, nil, raw)
		require.NoError(t, err)

		m, ok := res.(map[string]any)
		require.True(t, ok)

		selected, ok := m["selected_skus"].([]infernav.Candidate)
		require.True(t, ok)
		require.Len(t, selected, 1)
		require.Equal(t, "sku_map", selected[0].SkuId)
		require.Equal(t, 0.65, selected[0].Score)
	})
}
