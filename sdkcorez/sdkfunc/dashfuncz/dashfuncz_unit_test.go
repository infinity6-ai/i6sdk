package dashfuncz_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

type mockDashFunc struct {
	dashfuncz.UnimplementedDashFunc
	spec dashfuncz.DashSpec
	refs *dashfuncz.DashDataRefs
}

func (m *mockDashFunc) DashSpec() dashfuncz.DashSpec {
	return m.spec
}

func (m *mockDashFunc) DashDataRefs() *dashfuncz.DashDataRefs {
	return m.refs
}

func TestUnitDashFuncInterface(t *testing.T) {
	t.Run("MockDashFunc satisfies DashFunc interface with 3 data refs", func(t *testing.T) {
		inputSchema := &schemaz.Schema{}
		partitionSchema := &schemaz.Schema{}
		outputSchema := &schemaz.Schema{}

		refs := &dashfuncz.DashDataRefs{
			Input:      inputSchema,
			Partitions: partitionSchema,
			Output:     outputSchema,
		}

		spec := dashfuncz.DashSpec{
			Id:      "relevance-fashion-dash-funnel",
			Version: "v1",
			Table:   "dash",
		}

		var fn dashfuncz.DashFunc = &mockDashFunc{
			spec: spec,
			refs: refs,
		}

		require.Equal(t, spec, fn.DashSpec())
		require.Equal(t, refs, fn.DashDataRefs())
		require.Equal(t, inputSchema, fn.DashDataRefs().Input)
		require.Equal(t, partitionSchema, fn.DashDataRefs().Partitions)
		require.Equal(t, outputSchema, fn.DashDataRefs().Output)
	})

	t.Run("UnimplementedDashFunc panics on all methods", func(t *testing.T) {
		var u dashfuncz.UnimplementedDashFunc
		require.Panics(t, func() { _ = u.DashSpec() })
		require.Panics(t, func() { _ = u.DashDataRefs() })
	})
}
