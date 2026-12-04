package inferzrun_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitInferRun(t *testing.T) {
	fn := &inferzrun.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "infer-run", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientInfer, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Partitions)
		require.NotNil(t, refs.Output)
	})

	t.Run("InferRunId panic guard", func(t *testing.T) {
		var id inferzrun.InferRunId
		require.Panics(t, func() {
			_, _ = id.InferRun(t.Context(), fn)
		})
	})
}
