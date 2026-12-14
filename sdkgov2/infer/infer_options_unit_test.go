package infer_test

import (
	"context"
	"database/sql"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/infer"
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
				require.Equal(t, "evt_1", evt.Id)
				return nil
			},
			OnPostSelect: func(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
				postCalled = true
				require.Equal(t, "api_post", eventApi)
				require.Equal(t, "evt_1", evt.Id)
				return nil
			},
		}

		err := sink.EmitPreSelect(ctx, "api_pre", infer.TelemetryEvent{Id: "evt_1"})
		require.NoError(t, err)
		require.True(t, preCalled)

		err = sink.EmitPostSelect(ctx, "api_post", infer.TelemetryEvent{Id: "evt_1"})
		require.NoError(t, err)
		require.True(t, postCalled)
	})
}

func TestUnitInferExecuteOptions(t *testing.T) {
	t.Run("Options applied correctly", func(t *testing.T) {
		var opts infer.ExecuteOptions
		customCb := func(ctx context.Context, params any, preSelect any, postSelect any) error {
			return nil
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

	t.Run("Copies preSelect into postSelect in-place", func(t *testing.T) {
		type candidate struct {
			SkuId string  `json:"sku_id"`
			Score float64 `json:"score"`
		}
		type preSelect struct {
			RecId      string      `json:"rec_id"`
			Candidates []candidate `json:"candidates"`
		}
		type postSelect struct {
			RecId      string      `json:"rec_id"`
			Candidates []candidate `json:"candidates"`
		}

		pre := preSelect{
			RecId: "rec_123",
			Candidates: []candidate{
				{SkuId: "sku_1", Score: 0.95},
				{SkuId: "sku_2", Score: 0.85},
			},
		}
		var post postSelect

		err := infer.DefaultCallback(ctx, nil, pre, &post)
		require.NoError(t, err)
		require.Equal(t, "rec_123", post.RecId)
		require.Len(t, post.Candidates, 2)
		require.Equal(t, "sku_1", post.Candidates[0].SkuId)
		require.Equal(t, 0.95, post.Candidates[0].Score)
	})

	t.Run("Copies preSelect results into postSelect results in-place", func(t *testing.T) {
		type sku struct {
			SkuId string `json:"sku_id"`
		}
		type result struct {
			Rating float64 `json:"rating"`
			Skus   []sku   `json:"skus"`
		}
		type preSelect struct {
			RecId   string   `json:"rec_id"`
			Results []result `json:"results"`
		}
		type postSelect struct {
			RecId   string   `json:"rec_id"`
			Results []result `json:"results"`
		}

		pre := preSelect{
			RecId: "rec_456",
			Results: []result{
				{Rating: 0.99, Skus: []sku{{SkuId: "sku_100"}}},
			},
		}
		var post postSelect

		err := infer.DefaultCallback(ctx, nil, pre, &post)
		require.NoError(t, err)
		require.Equal(t, "rec_456", post.RecId)
		require.Len(t, post.Results, 1)
		require.Equal(t, 0.99, post.Results[0].Rating)
		require.Equal(t, "sku_100", post.Results[0].Skus[0].SkuId)
	})
}
