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

// TelemetryEvent carries native schema nodes across domain boundaries without hardcoded types.
type TelemetryEvent struct {
	Dataset      string
	ModelId      string
	ModelVersion string
	RecId        string
	Partitions   *schemaz.Schema
	Params       *schemaz.Schema
	Payload      *schemaz.Schema // PreSelect or PostSelect schema node
}

// PartitionsBytes formats Partitions schema node directly to JSON bytes.
func (e TelemetryEvent) PartitionsBytes() []byte {
	if e.Partitions == nil {
		return nil
	}
	return jsonz.MustFormat(e.Partitions).Bytes()
}

// ParamsBytes formats Params schema node directly to JSON bytes.
func (e TelemetryEvent) ParamsBytes() []byte {
	if e.Params == nil {
		return nil
	}
	return jsonz.MustFormat(e.Params).Bytes()
}

// PayloadBytes formats Payload schema node directly to JSON bytes.
func (e TelemetryEvent) PayloadBytes() []byte {
	if e.Payload == nil {
		return nil
	}
	return jsonz.MustFormat(e.Payload).Bytes()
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
	if _, err := jsonz.Copy(preSelect, postSelect); err != nil {
		return fmt.Errorf("error in default callabck: %w", err)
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
