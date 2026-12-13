package sdkspecz_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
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

func TestUnitInferFuncsInvocation(t *testing.T) {
	calledId := ""
	funcs := sdkspecz.NewInferFuncs(func(ctx context.Context, fn inferfuncz.InferFunc) (int, error) {
		calledId = fn.InferSpec().ModelId
		return 200, nil
	})

	require.NotNil(t, funcs.Relevance())
	relFuncs := funcs.Relevance().Funcs()
	require.Len(t, relFuncs, 1)

	code, err := funcs.Relevance().FashionInferFbtV1(context.Background(), &relevancefashioninferfbt.Func{})
	require.NoError(t, err)
	require.Equal(t, 200, code)
	require.Equal(t, "relevance-fashion-fbt", calledId)

	// Flat accessor on SdkInferFuncs
	code, err = funcs.RelevanceFashionInferFbtV1(context.Background(), &relevancefashioninferfbt.Func{})
	require.NoError(t, err)
	require.Equal(t, 200, code)
	require.Equal(t, "relevance-fashion-fbt", calledId)

	// Samples on RelevanceInferFuncs and SdkInferFuncs
	sampleFromGroup := funcs.Relevance().Samples().FashionInferFbtV1()
	require.NotEmpty(t, sampleFromGroup)
	require.Contains(t, sampleFromGroup, "input")

	sampleFromRoot := funcs.Samples().RelevanceFashionInferFbtV1()
	require.NotEmpty(t, sampleFromRoot)
	require.Contains(t, sampleFromRoot, "input")
}
