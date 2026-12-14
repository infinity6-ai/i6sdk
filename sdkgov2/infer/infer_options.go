package infer

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

// DBProvider resolves and opens a SQLite database connection for model feature and candidate lookups.
type DBProvider interface {
	GetDB(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error)
}

// DBProviderFunc is an adapter allowing ordinary functions to act as DBProvider.
type DBProviderFunc func(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error)

func (f DBProviderFunc) GetDB(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error) {
	return f(ctx, dataset, modelId, partitions)
}

// ModelPredictor abstracts machine learning model prediction (remote apitfz or local engine).
type ModelPredictor interface {
	Predict(ctx context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (outputs string, err error)
}

// PredictorFunc is an adapter allowing ordinary functions to act as ModelPredictor.
type PredictorFunc func(ctx context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (string, error)

func (f PredictorFunc) Predict(ctx context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (string, error) {
	return f(ctx, dataset, modelId, version, partitions, inputs)
}

// TelemetryModel identifies the model specification in a telemetry event.
type TelemetryModel struct {
	Id      string `json:"id"`
	Version string `json:"version"`
}

// TelemetryInfer wraps the model identity and the concrete inference payload.
type TelemetryInfer struct {
	Model   TelemetryModel  `json:"model"`
	Payload *schemaz.Schema `json:"payload"`
}

// TelemetryEvent represents the typed event item envelope sent to lake streaming ingestion.
type TelemetryEvent struct {
	Dataset         string          `json:"-"`
	Id              string          `json:"id"`
	CreatedAt       string          `json:"created_at"`
	Partitions      *schemaz.Schema `json:"partitions,omitempty"`
	Params          *schemaz.Schema `json:"params,omitempty"`
	InferPreSelect  *TelemetryInfer `json:"infer_pre_select,omitempty"`
	InferPostSelect *TelemetryInfer `json:"infer_post_select,omitempty"`
}

// EventSink abstracts domain-specific telemetry event dispatching.
type EventSink interface {
	EmitPreSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
	EmitPostSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
}

// EventSinkFunc provides a convenient mock or inline EventSink adapter.
type EventSinkFunc struct {
	OnPreSelect  func(ctx context.Context, eventApi string, evt TelemetryEvent) error
	OnPostSelect func(ctx context.Context, eventApi string, evt TelemetryEvent) error
}

func (s EventSinkFunc) EmitPreSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error {
	if s.OnPreSelect != nil {
		return s.OnPreSelect(ctx, eventApi, evt)
	}
	return nil
}

func (s EventSinkFunc) EmitPostSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error {
	if s.OnPostSelect != nil {
		return s.OnPostSelect(ctx, eventApi, evt)
	}
	return nil
}

// InferCallback signature populates postSelect in-place without JSON re-serialization bounces.
type InferCallback func(ctx context.Context, params any, preSelect any, postSelect any) error

// DefaultCallback executes the default passthrough copying preSelect to postSelect in-place.
func DefaultCallback(_ context.Context, _, preSelect, postSelect any) error {
	if preMap, ok := preSelect.(map[string]any); ok {
		if postMapPtr, ok := postSelect.(*any); ok {
			outMap := make(map[string]any)
			for k, v := range preMap {
				outMap[k] = v
			}
			var selectedSkuIds []string
			var selectedSkus []map[string]any

			if candidates, ok := preMap["candidates"].([]any); ok {
				for _, c := range candidates {
					if cMap, ok := c.(map[string]any); ok {
						selectedSkus = append(selectedSkus, cMap)
						if skuId, ok := cMap["sku_id"].(string); ok {
							selectedSkuIds = append(selectedSkuIds, skuId)
						}
					}
				}
			}

			if results, ok := preMap["results"].([]any); ok {
				for _, r := range results {
					if rMap, ok := r.(map[string]any); ok {
						rating := rMap["rating"]
						if skus, ok := rMap["skus"].([]any); ok {
							for _, s := range skus {
								if sMap, ok := s.(map[string]any); ok {
									selectedSkus = append(selectedSkus, map[string]any{
										"sku_id": sMap["sku_id"],
										"score":  rating,
									})
									if skuId, ok := sMap["sku_id"].(string); ok {
										selectedSkuIds = append(selectedSkuIds, skuId)
									}
								}
							}
						}
					}
				}
			}

			if len(selectedSkus) > 0 {
				outMap["selected_skus"] = selectedSkus
			}
			if len(selectedSkuIds) > 0 {
				outMap["selected_sku_ids"] = selectedSkuIds
			}
			*postMapPtr = outMap
			return nil
		}
	}
	if _, err := jsonz.Copy(preSelect, postSelect); err != nil {
		return fmt.Errorf("error in default callback: %w", err)
	}
	if psMap, ok := postSelect.(*any); ok {
		if m, ok := (*psMap).(map[string]any); ok {
			if _, ok := m["selected_skus"]; !ok {
				if cands, ok := m["candidates"]; ok {
					m["selected_skus"] = cands
				}
			}
			if _, ok := m["selected_sku_ids"]; !ok {
				if cands, ok := m["candidates"].([]any); ok {
					var ids []string
					for _, c := range cands {
						if cm, ok := c.(map[string]any); ok {
							if id, ok := cm["sku_id"].(string); ok {
								ids = append(ids, id)
							}
						}
					}
					if len(ids) > 0 {
						m["selected_sku_ids"] = ids
					}
				}
			}
		}
	} else if psMap, ok := postSelect.(map[string]any); ok {
		if _, ok := psMap["selected_skus"]; !ok {
			if cands, ok := psMap["candidates"]; ok {
				psMap["selected_skus"] = cands
			}
		}
		if _, ok := psMap["selected_sku_ids"]; !ok {
			if cands, ok := psMap["candidates"].([]any); ok {
				var ids []string
				for _, c := range cands {
					if cm, ok := c.(map[string]any); ok {
						if id, ok := cm["sku_id"].(string); ok {
							ids = append(ids, id)
						}
					}
				}
				if len(ids) > 0 {
					psMap["selected_sku_ids"] = ids
				}
			}
		}
	}
	return nil
}

// Options configures the recommendation inference client.
type Options struct {
	DBProvider DBProvider
	Predictor  ModelPredictor
	EventSink  EventSink
}

// ExecuteOptions configures per-call inference execution settings.
type ExecuteOptions struct {
	Limit     int
	Callback  InferCallback
	EventSink EventSink
}

// ExecuteOption configures an ExecuteOptions struct.
type ExecuteOption func(*ExecuteOptions)

// WithLimit overrides the maximum number of recommendation candidates to return.
func WithLimit(limit int) ExecuteOption {
	return func(o *ExecuteOptions) {
		o.Limit = limit
	}
}

// WithCallback attaches a custom post-processing callback to filter inventory and enrich items.
func WithCallback(cb InferCallback) ExecuteOption {
	return func(o *ExecuteOptions) {
		o.Callback = cb
	}
}

// WithEventSink overrides the telemetry event sink for a specific execution.
func WithEventSink(sink EventSink) ExecuteOption {
	return func(o *ExecuteOptions) {
		o.EventSink = sink
	}
}
