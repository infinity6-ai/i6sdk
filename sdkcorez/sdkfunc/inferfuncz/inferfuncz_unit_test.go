package inferfuncz_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/stretchr/testify/require"
)

type mockInferFunc struct {
	inferfuncz.UnimplementedInferFunc
	spec inferfuncz.InferSpec
	refs *inferfuncz.InferDataRefs
}

func (m *mockInferFunc) InferSpec() inferfuncz.InferSpec {
	return m.spec
}

func (m *mockInferFunc) InferDataRefs() *inferfuncz.InferDataRefs {
	return m.refs
}

func TestUnitInferFuncInterface(t *testing.T) {
	t.Run("MockInferFunc satisfies InferFunc interface with 5 data refs", func(t *testing.T) {
		inputSchema := &schemaz.Schema{}
		partitionSchema := &schemaz.Schema{}
		rawSchema := &schemaz.Schema{}
		showSchema := &schemaz.Schema{}
		outputSchema := &schemaz.Schema{}

		refs := &inferfuncz.InferDataRefs{
			Input:      inputSchema,
			Partitions: partitionSchema,
			Raw:        rawSchema,
			Show:       showSchema,
			Output:     outputSchema,
		}

		spec := inferfuncz.InferSpec{
			ModelId:  "relevance-fashion-fbt",
			Version:  "v1",
			EventApi: "ingest-stream-relevance-fashion-event",
		}

		var fn inferfuncz.InferFunc = &mockInferFunc{
			spec: spec,
			refs: refs,
		}

		require.Equal(t, spec, fn.InferSpec())
		require.Equal(t, refs, fn.InferDataRefs())
		require.Equal(t, inputSchema, fn.InferDataRefs().Input)
		require.Equal(t, partitionSchema, fn.InferDataRefs().Partitions)
		require.Equal(t, rawSchema, fn.InferDataRefs().Raw)
		require.Equal(t, showSchema, fn.InferDataRefs().Show)
		require.Equal(t, outputSchema, fn.InferDataRefs().Output)
	})

	t.Run("UnimplementedInferFunc panics on all methods", func(t *testing.T) {
		var u inferfuncz.UnimplementedInferFunc
		require.Panics(t, func() { _ = u.InferSpec() })
		require.Panics(t, func() { _ = u.InferDataRefs() })
	})
}
