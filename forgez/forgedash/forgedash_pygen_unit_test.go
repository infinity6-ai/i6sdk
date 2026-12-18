package forgedash_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedash"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitMethodNamePy(t *testing.T) {
	type testScenario struct {
		id   string
		want string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := forgedash.MethodNamePy(s.id)
		require.Equal(t, s.want, got)
	}

	t.Run("relevance funnel", func(t *testing.T) {
		check(t, testScenario{
			id:   "relevance-fashion-dash-funnel",
			want: "relevance_fashion_dash_funnel",
		})
	})

	t.Run("attached revenue", func(t *testing.T) {
		check(t, testScenario{
			id:   "relevance-fashion-dash-attached-revenue",
			want: "relevance_fashion_dash_attached_revenue",
		})
	})

	t.Run("product prefix stripped", func(t *testing.T) {
		check(t, testScenario{
			id:   "product-relevance-fashion-dash-coverage",
			want: "relevance_fashion_dash_coverage",
		})
	})
}

func TestUnitExtractTypedefsPy(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.AllDashFuncs()
	require.NotEmpty(t, funcs)

	parser := forgesdkfunc.New(forgepyschema.NewSdk())
	parsed := forgedash.ParseDashFuncsPy(ctx, parser, funcs)
	require.Len(t, parsed, 7)

	tds := forgedash.ExtractTypedefs(parsed)
	allTds := tds.All()
	require.NotEmpty(t, allTds)

	// Verify request and response typedefs for Funnel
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

func TestUnitWriteFuncFilePy(t *testing.T) {
	ctx := t.Context()
	fn := &relevancefashiondashfunnel.Func{}
	parser := forgesdkfunc.New(forgepyschema.NewSdk())
	parsed := forgedash.ParseDashFuncPy(ctx, parser, fn)

	code := forgedash.WriteFuncFilePy(ctx, parsed)
	require.Contains(t, code, "def call(")
	require.Contains(t, code, "services: Any,")
	require.Contains(t, code, "req: Optional[Union[sdkFuncRelevanceFashionDashFunnelReq, Dict[str, Any]]] = None,")
	require.Contains(t, code, "opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
	require.Contains(t, code, ") -> sdkFuncRelevanceFashionDashFunnelOutput:")
	require.Contains(t, code, "dash = services._dash()")
	require.Contains(t, code, "result = dash.query(query_opts)")
	require.Contains(t, code, "result = {\"results\": result}")
	require.Contains(t, code, "\"dash_name\": \"relevance-fashion-dash-funnel\",")
	require.Contains(t, code, "\"table\": \"results.relevance-fashion-store-dash\",")
	require.Contains(t, code, "def sample() -> Dict[str, Any]:")

	// Must NOT contain ML infer constructs
	require.NotContains(t, code, "select_results")
	require.NotContains(t, code, "infer = services._infer()")
	require.NotContains(t, code, "recshow")
	require.NotContains(t, code, "rec_id")
}

func TestUnitWriteDashClassPy(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.AllDashFuncs()
	parser := forgesdkfunc.New(forgepyschema.NewSdk())
	parsed := forgedash.ParseDashFuncsPy(ctx, parser, funcs)

	code := forgedash.WriteDashClassPy(ctx, parsed)
	require.Contains(t, code, "class DashQueries:")
	require.Contains(t, code, "def __init__(self, services: Any) -> None:")
	require.Contains(t, code, "def relevance_fashion_dash_funnel(")
	require.Contains(t, code, "def relevance_fashion_dash_attached_revenue(")
	require.Contains(t, code, "def relevance_fashion_dash_coverage(")
	require.Contains(t, code, "def relevance_fashion_dash_display_metrics_status(")
	require.Contains(t, code, "def relevance_fashion_dash_impacted_metrics_by_showcase_category(")
	require.Contains(t, code, "def relevance_fashion_dash_impacted_metrics_by_sku(")
	require.Contains(t, code, "def relevance_fashion_dash_list_showcase_categories(")
}
