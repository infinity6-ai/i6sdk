package forgejssdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitWrite(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		in          []*moldsdkfunc.SdkFunc
		mustContain []string
		wantEmpty   bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := forgejssdkfunc.Write(ctx, s.in)
		if s.wantEmpty {
			require.Empty(t, got)
			return
		}
		for _, substr := range s.mustContain {
			require.Contains(t, got, substr)
		}
	}

	t.Run("nil sdk funcs", func(t *testing.T) {
		check(t, testScenario{
			in:        nil,
			wantEmpty: true,
		})
	})

	t.Run("empty sdk funcs", func(t *testing.T) {
		check(t, testScenario{
			in:        []*moldsdkfunc.SdkFunc{},
			wantEmpty: true,
		})
	})

	t.Run("with client infer sdk func", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"class RelevanceFuncSamples {",
				"fashionFbtV1() {",
				"class RelevanceFuncs {",
				"async fashionFbtV1(req, selectResults, opts) {",
				"class FuncSamples {",
				"this.relevance = _wrapCallable(new RelevanceFuncSamples());",
				"productRelevanceFashionFbtV1() {",
				"class SdkFuncs {",
				"this.relevance = _wrapCallable(new RelevanceFuncs(services));",
				"async productRelevanceFashionFbtV1(req, selectResults, opts) {",
				"export { SdkFuncs, FuncSamples, RelevanceFuncs, RelevanceFuncSamples };",
			},
		})
	})

	t.Run("with gotyp in input and output", func(t *testing.T) {
		fn := &moldsdkfunc.SdkFunc{
			Spec: moldsdkfunc.SdkFuncSpec{
				Id:      "product-relevance-fashion-fbt",
				CamelId: "sdkFuncProductRelevanceFashionFbt",
				Version: "v1",
				Typ:     sdkfuncz.TypClientInfer,
			},
			Req: moldsdkfunc.Req{
				Input: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncProductRelevanceFashionFbtInput", GoTyp: "models.CustomInput", Name: "input"},
				},
				Partitions: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncProductRelevanceFashionFbtPartitions", GoTyp: "models.CustomPartitions", Name: "partitions"},
				},
			},
			Resp: moldsdkfunc.Resp{
				Output: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncProductRelevanceFashionFbtOutput", GoTyp: "models.CustomOutput", Name: "output"},
				},
			},
		}

		tds := forgejssdkfunc.ExtractTypedefs([]*moldsdkfunc.SdkFunc{fn})
		allTds := tds.All()
		require.Len(t, allTds, 4) // req, resp, enriched, selected
		var reqTd *typeastz.Typedef
		for _, td := range allTds {
			if td.Head.Name == "sdkFuncProductRelevanceFashionFbtReq" {
				reqTd = td
				break
			}
		}
		require.NotNil(t, reqTd)
		require.NotNil(t, reqTd.Properties)
		props := reqTd.Properties.All()
		require.Len(t, props, 2)
		require.Equal(t, "models.CustomInput", props[0].GoTyp)
		require.Equal(t, "models.CustomPartitions", props[1].GoTyp)

		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{fn},
			mustContain: []string{
				"class RelevanceFuncSamples {",
				"fashionFbtV1() {",
				"class RelevanceFuncs {",
				"async fashionFbtV1(req, selectResults, opts) {",
				"class SdkFuncs {",
				"async productRelevanceFashionFbtV1(req, selectResults, opts) {",
			},
		})
	})

	t.Run("panics when func is not registered in apicollectionz", func(t *testing.T) {
		fn := &moldsdkfunc.SdkFunc{
			Spec: moldsdkfunc.SdkFuncSpec{
				Id:      "unregistered-func",
				CamelId: "sdkFuncUnregistered",
				Version: "v1",
				Typ:     sdkfuncz.TypClientInfer,
			},
		}
		require.Panics(t, func() {
			forgejssdkfunc.Write(ctx, []*moldsdkfunc.SdkFunc{fn})
		})
	})

	t.Run("with client query sdk func", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashfunnel.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"class RelevanceFuncSamples {",
				"fashionDashFunnelV1() {",
				"class RelevanceFuncs {",
				"async fashionDashFunnelV1(req, opts) {",
				"class SdkFuncs {",
				"async productRelevanceFashionDashFunnelV1(req, opts) {",
			},
		})
	})

	t.Run("with client query sdk func without params", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashlistshowcasecategories.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"class RelevanceFuncSamples {",
				"fashionDashListShowcaseCategoriesV1() {",
				"class RelevanceFuncs {",
				"async fashionDashListShowcaseCategoriesV1(req, opts) {",
				"class SdkFuncs {",
				"async productRelevanceFashionDashListShowcaseCategoriesV1(req, opts) {",
			},
		})
	})
}

func TestUnitAllSdkFuncs(t *testing.T) {
	ctx := t.Context()
	funcs := apicollectionz.Funcs()
	require.NotEmpty(t, funcs)
	p := forgejssdkfunc.NewSdk()
	for _, fn := range funcs {
		parsed := p.ParseSdkFunc(ctx, fn)
		require.NotNil(t, parsed)
		require.Equal(t, fn.SdkFuncSpec().Id, parsed.Spec.Id)
		require.NotEmpty(t, parsed.Spec.CamelId)
	}
}
