package forgejssdkfunc_test

import (
	"sort"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

// joinFiles returns the content of every file, prefixed by its path, in path order.
func joinFiles(files map[string]string) string {
	var paths []string
	for p := range files {
		paths = append(paths, p)
	}
	sort.Strings(paths)
	var b strings.Builder
	for _, p := range paths {
		b.WriteString("// file: " + p + "\n" + files[p] + "\n")
	}
	return b.String()
}

func TestUnitWriteFiles(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		in          []*moldsdkfunc.SdkFunc
		mustContain []string
		wantEmpty   bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := joinFiles(forgejssdkfunc.WriteFiles(ctx, s.in))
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
				"// file: sdkfuncs/relevance/fashionFbtV1.js",
				"import \"../../types/index.js\";",
				"export async function call(services, req, selectResults, opts) {",
				"const infer = services.infer();",
				`eventApi: "ingestStreamRelevanceFashionEvent",`,
				"// file: sdkfuncs/relevance/index.js",
				"export class RelevanceFuncSamples {",
				"fashionFbtV1() {",
				"export class RelevanceFuncs {",
				"async fashionFbtV1(req, selectResults, opts) {",
				"return fashionFbtV1Module.call(this._services, req, selectResults, opts);",
				"// file: sdkfuncs/index.js",
				"export class FuncSamples {",
				"this.relevance = _wrapCallable(new RelevanceFuncSamples());",
				"relevanceFashionFbtV1() {",
				"export class SdkFuncs {",
				"this.relevance = _wrapCallable(new RelevanceFuncs(services));",
				"async relevanceFashionFbtV1(req, selectResults, opts) {",
				"export { RelevanceFuncs, RelevanceFuncSamples };",
			},
		})
	})

	t.Run("function file: call before sample", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
		got := forgejssdkfunc.WriteFiles(ctx, []*moldsdkfunc.SdkFunc{parsed})["sdkfuncs/relevance/fashionFbtV1.js"]
		callAt := strings.Index(got, "export async function call(")
		sampleAt := strings.Index(got, "export function sample(")
		require.GreaterOrEqual(t, callAt, 0)
		require.Greater(t, sampleAt, callAt)
	})

	t.Run("_services is a private class field, not a constructor assignment", func(t *testing.T) {
		// tsc keeps @private and @type in the .d.ts only on a class field.
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
		files := forgejssdkfunc.WriteFiles(ctx, []*moldsdkfunc.SdkFunc{parsed})
		field := "  /**\n   * @private\n   * @type {Services}\n   */\n  _services;\n"
		for _, name := range []string{"sdkfuncs/relevance/index.js", "sdkfuncs/index.js"} {
			got := files[name]
			require.Equal(t, 1, strings.Count(got, field), name)
			require.Less(t, strings.Index(got, field), strings.Index(got, "constructor(services) {"), name)
			require.NotContains(t, got, "     * @private", name)
			require.Contains(t, got, "    this._services = services;\n", name)
		}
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
				"export class RelevanceFuncSamples {",
				"fashionFbtV1() {",
				"export class RelevanceFuncs {",
				"async fashionFbtV1(req, selectResults, opts) {",
				"export class SdkFuncs {",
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
			forgejssdkfunc.WriteFiles(ctx, []*moldsdkfunc.SdkFunc{fn})
		})
	})

	t.Run("with client query sdk func", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashfunnel.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"export class RelevanceFuncSamples {",
				"fashionDashFunnelV1() {",
				"export class RelevanceFuncs {",
				"async fashionDashFunnelV1(req, opts) {",
				"params: req?.input,",
				"export class SdkFuncs {",
				"async relevanceFashionDashFunnelV1(req, opts) {",
			},
		})
	})

	t.Run("with client query sdk func without params", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashlistshowcasecategories.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"export class RelevanceFuncSamples {",
				"fashionDashListShowcaseCategoriesV1() {",
				"export class RelevanceFuncs {",
				"async fashionDashListShowcaseCategoriesV1(req, opts) {",
				"export class SdkFuncs {",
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
