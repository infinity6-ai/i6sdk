package infer

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
)

// DBProvider resolves and opens a SQLite database connection for a specific model partition.
type DBProvider interface {
	OpenDB(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error)
}

// DBProviderFunc is an adapter to allow the use of ordinary functions as DB providers.
type DBProviderFunc func(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error)

func (f DBProviderFunc) OpenDB(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error) {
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
	Model   TelemetryModel `json:"model"`
	Payload any            `json:"payload"`
}

// TelemetryEvent represents the typed event item envelope sent to lake streaming ingestion.
type TelemetryEvent struct {
	Dataset         string            `json:"-"`
	Id              string            `json:"id"`
	CreatedAt       string            `json:"created_at"`
	Partitions      map[string]string `json:"partitions,omitempty"`
	Params          any               `json:"params,omitempty"`
	InferPreSelect  *TelemetryInfer   `json:"infer_pre_select,omitempty"`
	InferPostSelect *TelemetryInfer   `json:"infer_post_select,omitempty"`
}

// EventSink abstracts domain-specific telemetry event dispatching.
type EventSink interface {
	EmitPreSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
	EmitPostSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
	EmitTableEvent(ctx context.Context, eventTable laketbnamez.TableName, evt any) error
}

// EventSinkFunc provides a convenient mock or inline EventSink adapter.
type EventSinkFunc struct {
	OnPreSelect  func(ctx context.Context, eventApi string, evt TelemetryEvent) error
	OnPostSelect func(ctx context.Context, eventApi string, evt TelemetryEvent) error
	OnTableEvent func(ctx context.Context, eventTable laketbnamez.TableName, evt any) error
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

func (s EventSinkFunc) EmitTableEvent(ctx context.Context, eventTable laketbnamez.TableName, evt any) error {
	if s.OnTableEvent != nil {
		return s.OnTableEvent(ctx, eventTable, evt)
	}
	return nil
}

// InferCallback signature populates postSelect in-place without JSON re-serialization bounces.
type InferCallback func(ctx context.Context, params any, preSelect any, postSelect any) error

// DefaultCallback executes the default passthrough copying preSelect to postSelect in-place.
func DefaultCallback(_ context.Context, _, preSelect, postSelect any) error {
	if _, err := jsonz.Copy(preSelect, postSelect); err != nil {
		return fmt.Errorf("error in default callback: %w", err)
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
