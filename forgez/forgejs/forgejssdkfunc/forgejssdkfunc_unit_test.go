package forgejssdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitExtractTypedefs(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	tds := forgejssdkfunc.ExtractTypedefs([]*forgesdkfunc.SdkFunc{fn})
	allTds := tds.All()
	require.NotEmpty(t, allTds)

	var fbtReq *typeastz.Typedef
	for _, td := range allTds {
		if td.Head.Name == "sdkFuncRelevanceFashionFbtReq" {
			fbtReq = td
			break
		}
	}
	require.NotNil(t, fbtReq)
	props := make(map[string]string)
	for _, p := range fbtReq.Properties.All() {
		props[p.Name] = p.Typ
	}
	require.Contains(t, props, "input", "must have input property")
	require.Contains(t, props, "partitions", "must have partitions property")
	require.Contains(t, props, "params", "must have params property")
	require.Equal(t, "sdkFuncRelevanceFashionFbtParams", props["params"])
}

func TestUnitWriteFuncFile(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	code := forgejssdkfunc.WriteFuncFile(ctx, fn)
	require.Contains(t, code, "* @param {sdkFuncRelevanceFashionFbtReq} [req]")
	require.Contains(t, code, "* @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtPre_select) => Promise<sdkFuncRelevanceFashionFbtPost_select | sdkFuncRelevanceFashionFbtSelected> | sdkFuncRelevanceFashionFbtPost_select | sdkFuncRelevanceFashionFbtSelected} [selectResults]")
	require.Contains(t, code, "* @returns {Promise<sdkFuncRelevanceFashionFbtOutput>}")
	require.Contains(t, code, "export async function call(services, req, selectResults, opts) {")
	require.Contains(t, code, "const infer = services._infer();")
	require.Contains(t, code, "const results = await infer.run({")
	require.Contains(t, code, "return await infer.selectResults({")
	require.Contains(t, code, "export function sample() {")
}

func TestUnitWriteGroupPackage(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	code := forgejssdkfunc.WriteGroupPackage(ctx, "relevance", []*forgesdkfunc.SdkFunc{fn})
	require.Contains(t, code, "* @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtPre_select) => Promise<sdkFuncRelevanceFashionFbtPost_select | sdkFuncRelevanceFashionFbtSelected> | sdkFuncRelevanceFashionFbtPost_select | sdkFuncRelevanceFashionFbtSelected} [selectResults]")
	require.Contains(t, code, "* @returns {Promise<sdkFuncRelevanceFashionFbtOutput>}")
	require.Contains(t, code, "import * as fashionFbtV1Module from \"./fashionFbtV1.js\";")
	require.NotContains(t, code, "function _wrapCallable(instance) {")
	require.Contains(t, code, "export class RelevanceFuncSamples {")
	require.Contains(t, code, "fashionFbtV1() {")
	require.Contains(t, code, "return fashionFbtV1Module.sample();")
	require.Contains(t, code, "export class RelevanceFuncs {")
	require.Contains(t, code, "this.samples = new RelevanceFuncSamples();")
	require.Contains(t, code, "async fashionFbtV1(req, selectResults, opts) {")
	require.Contains(t, code, "return fashionFbtV1Module.call(this._services, req, selectResults, opts);")
	require.Contains(t, code, "export default RelevanceFuncs;")
}

func TestUnitWriteRootAggregator(t *testing.T) {
	ctx := t.Context()
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	code := forgejssdkfunc.WriteRootAggregator(ctx, []*forgesdkfunc.SdkFunc{fn})
	require.Contains(t, code, "export class ProductSamples {")
	require.Contains(t, code, "export class Product {")
	require.Contains(t, code, "this.relevance = new RelevanceFuncs(services);")
	require.Contains(t, code, "RelevanceFuncs, RelevanceFuncSamples")
	require.NotContains(t, code, "class SdkFuncs {")
	require.NotContains(t, code, "class FuncSamples {")
}
