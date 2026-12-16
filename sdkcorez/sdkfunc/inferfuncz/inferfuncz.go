package inferfuncz

import (
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
)

// InferDataRefs models the 5 schema nodes of a machine learning recommendation pipeline.
type InferDataRefs struct {
	// Input provides the schema definition for environment and routing parameters (e.g. dataset).
	Input *schemaz.Schema
	// Partitions provides the schema definition for model partition keys (e.g. store_id, version).
	Partitions *schemaz.Schema
	// Params provides the schema definition for model input parameters (e.g. skus, session_id, user_id).
	Params *schemaz.Schema
	// PreSelect provides the schema definition for candidate ML model outputs prior to business selection.
	PreSelect *schemaz.Schema
	// PostSelect provides the schema definition for surviving items and stockouts post selection.
	PostSelect *schemaz.Schema
}

// InferSpec contains metadata specific to ML inference pipelines.
type InferSpec struct {
	// ModelId is the registered ML model identifier (e.g. "relevance-fashion-fbt").
	ModelId string
	// Version is the model version string (e.g. "v1").
	Version string
	// EventTable specifies the dedicated lake table for telemetry ingestion.
	EventTable laketbnamez.TableName
}

// InferFunc defines the contract for machine learning recommendation workflows.
type InferFunc interface {
	// InferSpec returns the ML model specification and telemetry table metadata.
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
