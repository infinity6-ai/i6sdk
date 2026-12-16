package sdkspecz_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitInferFuncsCatalog(t *testing.T) {
	type testScenario struct {
		id           string
		wantEventApi string
		wantGroup    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		fn := sdkspecz.InferFunc(s.id)
		require.NotNil(t, fn)
		spec := fn.InferSpec()
		require.Equal(t, s.id, spec.ModelId)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, s.wantEventApi, spec.EventApi)

		foundFn, ok := sdkspecz.FindInferFunc(s.id)
		require.True(t, ok)
		require.Equal(t, fn, foundFn)

		grp := sdkspecz.InferFuncGroup(s.id)
		require.Equal(t, s.wantGroup, grp)

		foundGrp, ok := sdkspecz.FindInferFuncGroup(s.id)
		require.True(t, ok)
		require.Equal(t, s.wantGroup, foundGrp)

		// Test v2 lookup
		fnV2 := sdkspecz.InferFuncV2(s.id)
		require.NotNil(t, fnV2)
		specV2 := fnV2.InferSpecV2()
		require.Equal(t, s.id, specV2.ModelId)
		require.Equal(t, "relevance-fashion-infer-event-fbt", specV2.EventTable.Get())

		foundFnV2, ok := sdkspecz.FindInferFuncV2(s.id)
		require.True(t, ok)
		require.Equal(t, fnV2, foundFnV2)

		// Test Sample generation
		sample := sdkspecz.Sample(fn)
		require.NotNil(t, sample)
		sampleMap, ok := sample.(map[string]any)
		require.True(t, ok)
		require.Contains(t, sampleMap, "input")
		require.Contains(t, sampleMap, "partitions")
	}

	funcs := sdkspecz.AllInferFuncs()
	require.Len(t, funcs, 1)
	require.Equal(t, funcs, sdkspecz.InferFuncList())

	t.Run("Relevance Fashion FBT InferFunc", func(t *testing.T) {
		check(t, testScenario{
			id:           "relevance-fashion-fbt",
			wantEventApi: "ingest-stream-relevance-fashion-event",
			wantGroup:    "relevance",
		})
	})
}

func TestUnitInferFuncsLookupsNotFound(t *testing.T) {
	_, ok := sdkspecz.FindInferFunc("non-existent-infer-model")
	require.False(t, ok)

	require.Panics(t, func() {
		_ = sdkspecz.InferFunc("non-existent-infer-model")
	})

	grp, ok := sdkspecz.FindInferFuncGroup("non-existent-infer-model")
	require.False(t, ok)
	require.Empty(t, grp)

	require.Panics(t, func() {
		_ = sdkspecz.InferFuncGroup("non-existent-infer-model")
	})
}
