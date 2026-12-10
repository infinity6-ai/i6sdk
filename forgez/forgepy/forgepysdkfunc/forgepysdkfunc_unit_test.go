package forgepysdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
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
		got := forgepysdkfunc.Write(ctx, s.in)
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
		parsed := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"class SdkFuncs:",
				"def relevance_fashion_fbt_v1(",
				"req: sdkFuncRelevanceFashionFbtReq,",
				"select_results: Optional[Callable[[sdkFuncRelevanceFashionFbtReq, sdkFuncRelevanceFashionFbtOutput], sdkFuncRelevanceFashionFbtSelected]] = None,",
				") -> sdkFuncRelevanceFashionFbtSelected:",
				"Get Bought Together",
				"\"model_name\": \"relevance-fashion-fbt\",",
				"partitions[\"version\"] = \"v1\"",
				"infer.select_results({",
			},
		})
	})

	t.Run("with client query sdk func", func(t *testing.T) {
		parsed := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashfunnel.Func{})
		check(t, testScenario{
			in: []*moldsdkfunc.SdkFunc{parsed},
			mustContain: []string{
				"class SdkFuncs:",
				"def relevance_fashion_dash_funnel_v1(",
				"req: sdkFuncRelevanceFashionDashFunnelReq,",
				") -> sdkFuncRelevanceFashionDashFunnelOutput:",
				"dash = self._services.dash()",
				"\"dash_name\": \"relevance-fashion-dash-funnel\",",
			},
		})
	})
}

func TestUnitExtractTypedefs(t *testing.T) {
	ctx := t.Context()
	parsed := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
	tds := forgepysdkfunc.ExtractTypedefs([]*moldsdkfunc.SdkFunc{parsed})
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
	require.True(t, hasSelected, "must contain selected typedef")
	require.True(t, hasEnriched, "must contain enriched typedef")
}

func TestUnitAllSdkFuncs(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.Funcs()
	require.NotEmpty(t, funcs)
	for _, fn := range funcs {
		parsed := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, fn)
		require.NotNil(t, parsed)
		require.Equal(t, fn.SdkFuncSpec().Id, parsed.Spec.Id)
		require.NotEmpty(t, parsed.Spec.CamelId)
	}
}

func TestUnitWriteFuncFile(t *testing.T) {
	ctx := t.Context()

	t.Run("client infer func", func(t *testing.T) {
		fn := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
		code := forgepysdkfunc.WriteFuncFile(ctx, fn)
		require.Contains(t, code, "def call(")
		require.Contains(t, code, "services: Any,")
		require.Contains(t, code, "req: Optional[Union[sdkFuncRelevanceFashionFbtReq, Dict[str, Any]]] = None,")
		require.Contains(t, code, "select_results: Optional[Callable[[sdkFuncRelevanceFashionFbtReq, sdkFuncRelevanceFashionFbtOutput], sdkFuncRelevanceFashionFbtSelected]] = None,")
		require.Contains(t, code, "opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		require.Contains(t, code, ") -> sdkFuncRelevanceFashionFbtSelected:")
		require.Contains(t, code, "infer = services.infer()")
		require.Contains(t, code, "infer.select_results({")
		require.Contains(t, code, "def sample() -> Dict[str, Any]:")
	})

	t.Run("client query func", func(t *testing.T) {
		fn := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashfunnel.Func{})
		code := forgepysdkfunc.WriteFuncFile(ctx, fn)
		require.Contains(t, code, "def call(")
		require.Contains(t, code, "services: Any,")
		require.Contains(t, code, "req: Optional[Union[sdkFuncRelevanceFashionDashFunnelReq, Dict[str, Any]]] = None,")
		require.Contains(t, code, "opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		require.Contains(t, code, ") -> sdkFuncRelevanceFashionDashFunnelOutput:")
		require.Contains(t, code, "dash = services.dash()")
		require.Contains(t, code, "def sample() -> Dict[str, Any]:")
	})
}

func TestUnitWriteGroupPackage(t *testing.T) {
	ctx := t.Context()
	fn := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	code := forgepysdkfunc.WriteGroupPackage(ctx, "relevance", []*moldsdkfunc.SdkFunc{fn})
	require.Contains(t, code, "from . import fashion_fbt_v1")
	require.Contains(t, code, "class RelevanceFuncSamples:")
	require.Contains(t, code, "def fashion_fbt_v1(self) -> Dict[str, Any]:")
	require.Contains(t, code, "return fashion_fbt_v1.sample()")
	require.Contains(t, code, "class RelevanceFuncs:")
	require.Contains(t, code, "def fashion_fbt_v1(")
	require.Contains(t, code, "return fashion_fbt_v1.call(self._services, req=req, select_results=select_results, opts=opts)")
	require.Contains(t, code, "__all__ = [\"RelevanceFuncs\", \"RelevanceFuncSamples\"]")
}

func TestUnitWriteRootAggregator(t *testing.T) {
	ctx := t.Context()
	fn := forgepysdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	code := forgepysdkfunc.WriteRootAggregator(ctx, []*moldsdkfunc.SdkFunc{fn})
	require.Contains(t, code, "from .relevance import RelevanceFuncs, RelevanceFuncSamples")
	require.Contains(t, code, "class FuncSamples:")
	require.Contains(t, code, "self.relevance = RelevanceFuncSamples()")
	require.Contains(t, code, "def relevance_fashion_fbt_v1(self) -> Dict[str, Any]:")
	require.Contains(t, code, "return self.relevance.fashion_fbt_v1()")
	require.Contains(t, code, "class SdkFuncs:")
	require.Contains(t, code, "self.relevance = RelevanceFuncs(services)")
	require.Contains(t, code, "def relevance_fashion_fbt_v1(")
	require.Contains(t, code, "return self.relevance.fashion_fbt_v1(req=req, select_results=select_results, opts=opts)")
}
