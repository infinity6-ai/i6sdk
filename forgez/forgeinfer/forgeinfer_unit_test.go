package forgeinfer_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgeinfer"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitMethodName(t *testing.T) {
	type testScenario struct {
		id     string
		wantPy string
		wantJs string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		gotPy := forgeinfer.MethodNamePy(s.id)
		require.Equal(t, s.wantPy, gotPy)
		gotJs := forgeinfer.MethodNameJs(s.id)
		require.Equal(t, s.wantJs, gotJs)
	}

	t.Run("fbt model", func(t *testing.T) {
		check(t, testScenario{
			id:     "relevance-fashion-fbt",
			wantPy: "relevance_fashion_fbt",
			wantJs: "relevanceFashionFbt",
		})
	})

	t.Run("product prefix stripped", func(t *testing.T) {
		check(t, testScenario{
			id:     "product-relevance-fashion-fbt",
			wantPy: "relevance_fashion_fbt",
			wantJs: "relevanceFashionFbt",
		})
	})
}

func TestUnitExtractTypedefs(t *testing.T) {
	ctx := t.Context()
	fn := &relevancefashioninferfbt.Func{}
	parsed := forgesdkfunc.New(nil).ParseInferFunc(ctx, fn)
	require.NotNil(t, parsed)

	tds := forgeinfer.ExtractTypedefs([]*forgesdkfunc.SdkFunc{parsed})
	allTds := tds.All()
	require.NotEmpty(t, allTds)

	var hasReq, hasResp, hasSelected, hasEnriched bool
	for _, td := range allTds {
		if td.Head.Name == "sdkFuncRelevanceFashionFbtReq" {
			hasReq = true
		}
		if td.Head.Name == "sdkFuncRelevanceFashionFbtResp" {
			hasResp = true
		}
		if td.Head.Name == "sdkFuncRelevanceFashionFbtSelected" {
			hasSelected = true
		}
		if td.Head.Name == "sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched" {
			hasEnriched = true
		}
	}
	require.True(t, hasReq, "must contain req typedef")
	require.True(t, hasResp, "must contain resp typedef")
	require.False(t, hasSelected, "must not contain legacy selected typedef")
	require.False(t, hasEnriched, "must not contain legacy enriched typedef")
}

func TestUnitSampleLiterals(t *testing.T) {
	ctx := t.Context()
	fn := &relevancefashioninferfbt.Func{}
	parsed := forgesdkfunc.New(nil).ParseInferFunc(ctx, fn)

	pySample := forgeinfer.SampleLiteralPy(parsed)
	require.Contains(t, pySample, "input")
	require.Contains(t, pySample, "partitions")

	jsSample := forgeinfer.SampleLiteralJs(parsed)
	require.Contains(t, jsSample, "input")
	require.Contains(t, jsSample, "partitions")
}
