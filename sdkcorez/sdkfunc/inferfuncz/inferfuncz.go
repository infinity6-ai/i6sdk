package inferfuncz

import (
	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

// InferDataRefs models the 5 distinct schema nodes of a machine learning recommendation pipeline.
type InferDataRefs struct {
	// Input provides the schema definition for request arguments (dataset, params).
	Input *schemaz.Schema
	// Partitions provides the schema definition for model partition keys (store_id, version).
	Partitions *schemaz.Schema
	// PreSelect provides the schema definition for candidate ML model outputs prior to business selection.
	PreSelect *schemaz.Schema
	// PostSelect provides the schema definition for surviving items and stockouts post selection (without enrich).
	PostSelect *schemaz.Schema
	// Output provides the schema definition for the wrapped response envelope with enrich passthrough.
	Output *schemaz.Schema
}

// InferSpec contains metadata specific to ML inference pipelines.
type InferSpec struct {
	// ModelId is the registered ML model identifier (e.g. "relevance-fashion-fbt").
	ModelId string
	// Version is the model version string (e.g. "v1").
	Version string
	// EventApi specifies the telemetry ingestion endpoint identifier.
	EventApi string
}

// InferFunc defines the contract for machine learning recommendation workflows.
type InferFunc interface {
	// InferSpec returns the ML model specification and telemetry metadata.
	InferSpec() InferSpec
	// InferDataRefs returns the 5 distinct schema nodes governing the pipeline.
	InferDataRefs() *InferDataRefs
}

// UnimplementedInferFunc provides default panicking stubs for code generation.
type UnimplementedInferFunc struct{}

func (UnimplementedInferFunc) InferSpec() InferSpec {
	panic("InferSpec not implemented: run 'go generate ./...'")
}

func (UnimplementedInferFunc) InferDataRefs() *InferDataRefs {
	panic("InferDataRefs not implemented: run 'go generate ./...'")
}
