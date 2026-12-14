package forgejssdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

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
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	code := forgejssdkfunc.WriteFuncFile(ctx, fn)
	require.Contains(t, code, "export async function call(services, req, selectResults, opts) {")
	require.Contains(t, code, "const infer = services.infer();")
	require.Contains(t, code, "const results = await infer.run({")
	require.Contains(t, code, "return await infer.selectResults({")
	require.Contains(t, code, "export function sample() {")
}

func TestUnitWriteGroupPackage(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	code := forgejssdkfunc.WriteGroupPackage(ctx, "relevance", []*forgesdkfunc.SdkFunc{fn})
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
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	code := forgejssdkfunc.WriteRootAggregator(ctx, []*forgesdkfunc.SdkFunc{fn})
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
