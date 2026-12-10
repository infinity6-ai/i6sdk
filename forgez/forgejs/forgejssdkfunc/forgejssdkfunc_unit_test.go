package forgejssdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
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
				`eventApi: "ingestStreamRelevanceFashionEvent",`,
				"class FuncSamples {",
				"this.relevance = _wrapCallable(new RelevanceFuncSamples());",
				"relevanceFashionFbtV1() {",
				"class SdkFuncs {",
				"this.relevance = _wrapCallable(new RelevanceFuncs(services));",
				"async relevanceFashionFbtV1(req, selectResults, opts) {",
				"export { SdkFuncs, FuncSamples, RelevanceFuncs, RelevanceFuncSamples };",
			},
		})
	})

	t.Run("with gotyp in input and output", func(t *testing.T) {
		fn := &moldsdkfunc.SdkFunc{
			Spec: moldsdkfunc.SdkFuncSpec{
				Id:      "relevance-fashion-fbt",
				CamelId: "sdkFuncRelevanceFashionFbt",
				Version: "v1",
				Typ:     sdkfuncz.TypClientInfer,
			},
			Req: moldsdkfunc.Req{
				Input: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncRelevanceFashionFbtInput", GoTyp: "models.CustomInput", Name: "input"},
				},
				Partitions: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncRelevanceFashionFbtPartitions", GoTyp: "models.CustomPartitions", Name: "partitions"},
				},
			},
			Resp: moldsdkfunc.Resp{
				Output: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncRelevanceFashionFbtOutput", GoTyp: "models.CustomOutput", Name: "output"},
				},
			},
		}

		tds := forgejssdkfunc.ExtractTypedefs([]*moldsdkfunc.SdkFunc{fn})
		allTds := tds.All()
		require.Len(t, allTds, 4) // req, resp, enriched, selected
		var reqTd *typeastz.Typedef
		for _, td := range allTds {
			if td.Head.Name == "sdkFuncRelevanceFashionFbtReq" {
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
				"async relevanceFashionFbtV1(req, selectResults, opts) {",
			},
		})
	})

	t.Run("panics when func is not registered in sdkspecz", func(t *testing.T) {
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
				"params: req?.input,",
				"class SdkFuncs {",
				"async relevanceFashionDashFunnelV1(req, opts) {",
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
				"async relevanceFashionDashListShowcaseCategoriesV1(req, opts) {",
			},
		})
	})
}

func TestUnitAllSdkFuncs(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.Funcs()
	require.NotEmpty(t, funcs)
	p := forgejssdkfunc.NewSdk()
	for _, fn := range funcs {
		parsed := p.ParseSdkFunc(ctx, fn)
		require.NotNil(t, parsed)
		require.Equal(t, fn.SdkFuncSpec().Id, parsed.Spec.Id)
		require.NotEmpty(t, parsed.Spec.CamelId)
	}
}

func TestUnitWriteFuncFile(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	code := forgejssdkfunc.WriteFuncFile(ctx, fn)
	require.Contains(t, code, "export async function call(services, req, selectResults, opts) {")
	require.Contains(t, code, "const infer = services.infer();")
	require.Contains(t, code, "const results = await infer.run({")
	require.Contains(t, code, "return await infer.selectResults({")
	require.Contains(t, code, "export function sample() {")
}

func TestUnitWriteGroupPackage(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	code := forgejssdkfunc.WriteGroupPackage(ctx, "relevance", []*moldsdkfunc.SdkFunc{fn})
	require.Contains(t, code, "import * as fashionFbtV1Module from \"./fashionFbtV1.js\";")
	require.Contains(t, code, "function _wrapCallable(instance) {")
	require.Contains(t, code, "export class RelevanceFuncSamples {")
	require.Contains(t, code, "fashionFbtV1() {")
	require.Contains(t, code, "return fashionFbtV1Module.sample();")
	require.Contains(t, code, "export class RelevanceFuncs {")
	require.Contains(t, code, "this.samples = _wrapCallable(new RelevanceFuncSamples());")
	require.Contains(t, code, "async fashionFbtV1(req, selectResults, opts) {")
	require.Contains(t, code, "return fashionFbtV1Module.call(this._services, req, selectResults, opts);")
	require.Contains(t, code, "export default RelevanceFuncs;")
}

func TestUnitWriteRootAggregator(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	code := forgejssdkfunc.WriteRootAggregator(ctx, []*moldsdkfunc.SdkFunc{fn})
	require.Contains(t, code, "import { RelevanceFuncs, RelevanceFuncSamples } from \"./relevance/index.js\";")
	require.Contains(t, code, "function _wrapCallable(instance) {")
	require.Contains(t, code, "export class FuncSamples {")
	require.Contains(t, code, "this.relevance = _wrapCallable(new RelevanceFuncSamples());")
	require.Contains(t, code, "relevanceFashionFbtV1() {")
	require.Contains(t, code, "return this.relevance.fashionFbtV1();")
	require.Contains(t, code, "export class SdkFuncs {")
	require.Contains(t, code, "this.samples = _wrapCallable(new FuncSamples());")
	require.Contains(t, code, "this.relevance = _wrapCallable(new RelevanceFuncs(services));")
	require.Contains(t, code, "async relevanceFashionFbtV1(req, selectResults, opts) {")
	require.Contains(t, code, "return this.relevance.fashionFbtV1(req, selectResults, opts);")
	require.Contains(t, code, "export default SdkFuncs;")
}
