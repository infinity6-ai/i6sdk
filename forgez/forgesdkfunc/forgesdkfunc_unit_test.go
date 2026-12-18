package forgesdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/gox/fsz/fsz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/stretchr/testify/require"
)

func newSchemaParser() *schemamold.Parser {
	return schemamold.New().
		AddKnownType(fsz.FileStat{}, typeastz.TypFileStat)
}

func TestUnitParseInferFunc(t *testing.T) {
	ctx := t.Context()
	parser := forgesdkfunc.New(newSchemaParser())

	fn := &relevancefashioninferfbt.Func{}
	parsed := parser.ParseInferFunc(ctx, fn)

	require.NotNil(t, parsed)
	require.Equal(t, "relevance-fashion-fbt", parsed.Spec.Id)
	require.Equal(t, "sdkFuncRelevanceFashionFbt", parsed.Spec.CamelId)
	require.Equal(t, "v1", parsed.Spec.Version)
	require.Equal(t, forgesdkfunc.TypClientInfer, parsed.Spec.Typ)
	require.Equal(t, "relevance-fashion-infer-event-fbt", parsed.Spec.Table)
	require.Equal(t, "relevance-fashion-infer-event-fbt", parsed.Spec.EventTable.Get())
	require.NotEmpty(t, parsed.Typedefs.All())

	parsedFuncs := parser.ParseInferFuncs(ctx, []inferfuncz.InferFunc{fn})
	require.Len(t, parsedFuncs.Funcs(), 1)
	require.Equal(t, "relevance-fashion-fbt", parsedFuncs.Funcs()[0].Spec.Id)
}

func TestUnitParseDashFunc(t *testing.T) {
	ctx := t.Context()
	parser := forgesdkfunc.New(newSchemaParser())

	fn := &relevancefashiondashfunnel.Func{}
	parsed := parser.ParseDashFunc(ctx, fn)

	require.NotNil(t, parsed)
	require.Equal(t, "relevance-fashion-dash-funnel", parsed.Spec.Id)
	require.Equal(t, "sdkFuncRelevanceFashionDashFunnel", parsed.Spec.CamelId)
	require.Equal(t, "v1", parsed.Spec.Version)
	require.Equal(t, forgesdkfunc.TypClientQuery, parsed.Spec.Typ)
	require.Equal(t, "results.relevance-fashion-store-dash", parsed.Spec.Table)
	require.NotEmpty(t, parsed.Typedefs.All())

	// Test slice parsing
	parsedFuncs := parser.ParseDashFuncs(ctx, []dashfuncz.DashFunc{fn})
	require.Len(t, parsedFuncs.Funcs(), 1)
	require.Equal(t, "relevance-fashion-dash-funnel", parsedFuncs.Funcs()[0].Spec.Id)
}
