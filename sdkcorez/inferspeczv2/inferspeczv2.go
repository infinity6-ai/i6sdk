package inferspeczv2

import (
	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

type InferDataRefs struct {
	Partitions *schemaz.Schema
	Params     *schemaz.Schema
	PreSelect  *schemaz.Schema
	PostSelect *schemaz.Schema
}

type InferSpec struct {
	ModelId  string
	Version  string
	EventApi string
}

type InferFunc interface {
	InferSpecV2() InferSpec
	InferDataRefsV2() *InferDataRefs
}

type UnimplementedInferFunc struct{}

func (UnimplementedInferFunc) InferSpecV2() InferSpec {
	panic("InferSpecV2 not implemented")
}

func (UnimplementedInferFunc) InferDataRefsV2() *InferDataRefs {
	panic("InferDataRefsV2 not implemented")
}
