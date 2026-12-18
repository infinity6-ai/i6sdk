package forgedash_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedash"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitMethodNameJs(t *testing.T) {
	type testScenario struct {
		id   string
		want string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := forgedash.MethodNameJs(s.id)
		require.Equal(t, s.want, got)
	}

	t.Run("relevance funnel", func(t *testing.T) {
		check(t, testScenario{
			id:   "relevance-fashion-dash-funnel",
			want: "relevanceFashionDashFunnel",
		})
	})

	t.Run("attached revenue", func(t *testing.T) {
		check(t, testScenario{
			id:   "relevance-fashion-dash-attached-revenue",
			want: "relevanceFashionDashAttachedRevenue",
		})
	})

	t.Run("product prefix stripped", func(t *testing.T) {
		check(t, testScenario{
			id:   "product-relevance-fashion-dash-coverage",
			want: "relevanceFashionDashCoverage",
		})
	})
}

func TestUnitExtractTypedefsJs(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.AllDashFuncs()
	require.NotEmpty(t, funcs)

	parser := forgesdkfunc.New(forgejsschema.NewSdk())
	parsed := forgedash.ParseDashFuncsJs(ctx, parser, funcs)
	require.Len(t, parsed, 7)

	tds := forgedash.ExtractTypedefs(parsed)
	allTds := tds.All()
	require.NotEmpty(t, allTds)

	var hasReq, hasResp bool
	for _, td := range allTds {
		if td.Head.Name == "sdkFuncRelevanceFashionDashFunnelReq" {
			hasReq = true
		}
		if td.Head.Name == "sdkFuncRelevanceFashionDashFunnelResp" {
			hasResp = true
		}
	}
	require.True(t, hasReq, "must contain req typedef")
	require.True(t, hasResp, "must contain resp typedef")
}

func TestUnitWriteFuncFileJs(t *testing.T) {
	ctx := t.Context()
	fn := &relevancefashiondashfunnel.Func{}
	parser := forgesdkfunc.New(forgejsschema.NewSdk())
	parsed := forgedash.ParseDashFuncJs(ctx, parser, fn)

	code := forgedash.WriteFuncFileJs(ctx, parsed)
	require.Contains(t, code, "export async function call(services: any, req?: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput> {")
	require.Contains(t, code, "const dash = services._dash();")
	require.Contains(t, code, "const result = await dash.query({")
	require.Contains(t, code, "return { results: result };")
	require.Contains(t, code, "dashName: \"relevance-fashion-dash-funnel\",")
	require.Contains(t, code, "table: \"results.relevance-fashion-store-dash\",")
	require.Contains(t, code, "export function sample(): Record<string, any> {")

	// Must NOT contain ML infer constructs
	require.NotContains(t, code, "selectResults")
	require.NotContains(t, code, "services.infer()")
	require.NotContains(t, code, "recshow")
	require.NotContains(t, code, "recId")
}

func TestUnitWriteDashClassJs(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.AllDashFuncs()
	parser := forgesdkfunc.New(forgejsschema.NewSdk())
	parsed := forgedash.ParseDashFuncsJs(ctx, parser, funcs)

	code := forgedash.WriteDashClassJs(ctx, parsed)
	require.Contains(t, code, "export class DashQueries {")
	require.Contains(t, code, "constructor(private services: any) {}")
	require.Contains(t, code, "async relevanceFashionDashFunnel(")
	require.Contains(t, code, "async relevanceFashionDashAttachedRevenue(")
	require.Contains(t, code, "async relevanceFashionDashCoverage(")
	require.Contains(t, code, "async relevanceFashionDashDisplayMetricsStatus(")
	require.Contains(t, code, "async relevanceFashionDashImpactedMetricsByShowcaseCategory(")
	require.Contains(t, code, "async relevanceFashionDashImpactedMetricsBySku(")
	require.Contains(t, code, "async relevanceFashionDashListShowcaseCategories(")
}
