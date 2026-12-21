package forgeinfer_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgeinfer"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFuncFileJs(t *testing.T) {
	ctx := t.Context()
	fn := &relevancefashioninferfbt.Func{}
	parser := forgesdkfunc.New(forgejsschema.NewSdk())
	parsed := forgeinfer.ParseInferFuncJs(ctx, parser, fn)

	code := forgeinfer.WriteFuncFileJs(ctx, parsed)
	require.Contains(t, code, "export async function call(")
	require.Contains(t, code, "services: any,")
	require.Contains(t, code, "req?: sdkFuncRelevanceFashionFbtReq,")
	require.Contains(t, code, "selectResults?: (req: sdkFuncRelevanceFashionFbtReq, output: sdkFuncRelevanceFashionFbtPreSelect) => Promise<sdkFuncRelevanceFashionFbtPostSelect | sdkFuncRelevanceFashionFbtSelected> | sdkFuncRelevanceFashionFbtPostSelect | sdkFuncRelevanceFashionFbtSelected,")
	require.Contains(t, code, "opts?: ServiceOptions,")
	require.Contains(t, code, "): Promise<sdkFuncRelevanceFashionFbtOutput> {")
	require.Contains(t, code, "const infer = services._infer();")
	require.Contains(t, code, "const results = await infer.run({")
	require.Contains(t, code, "modelName: \"relevance-fashion-fbt\",")
	require.Contains(t, code, "eventTable: \"relevance-fashion-infer-event-fbt\",")
	require.Contains(t, code, "return await infer.selectResults({")
	require.Contains(t, code, "recId: results.rec_id,")
	require.Contains(t, code, "selectResults: selectResults,")
	require.Contains(t, code, "export function sample(): Record<string, any> {")
}

func TestUnitWriteInferClassJs(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.AllInferFuncs()
	require.NotEmpty(t, funcs)

	parser := forgesdkfunc.New(forgejsschema.NewSdk())
	parsed := forgeinfer.ParseInferFuncsJs(ctx, parser, funcs)
	require.Len(t, parsed, 1)

	code := forgeinfer.WriteInferClassJs(ctx, parsed)
	require.Contains(t, code, "export class InferQueries {")
	require.Contains(t, code, "constructor(private services: any) {}")
	require.Contains(t, code, "async relevanceFashionFbt(")
	require.Contains(t, code, "req?: Types.sdkFuncRelevanceFashionFbtReq,")
	require.Contains(t, code, "selectResults?: (req: Types.sdkFuncRelevanceFashionFbtReq, output: Types.sdkFuncRelevanceFashionFbtPreSelect) => Promise<Types.sdkFuncRelevanceFashionFbtPostSelect | Types.sdkFuncRelevanceFashionFbtSelected> | Types.sdkFuncRelevanceFashionFbtPostSelect | Types.sdkFuncRelevanceFashionFbtSelected,")
	require.Contains(t, code, "const infer = this.services._infer();")
	require.Contains(t, code, "return await infer.selectResults({")
}
