package forgeinfer_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgeinfer"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFuncFilePy(t *testing.T) {
	ctx := t.Context()
	fn := &relevancefashioninferfbt.Func{}
	parser := forgesdkfunc.New(forgepyschema.NewSdk())
	parsed := forgeinfer.ParseInferFuncPy(ctx, parser, fn)

	code := forgeinfer.WriteFuncFilePy(ctx, parsed)
	require.Contains(t, code, "def call(")
	require.Contains(t, code, "services: Any,")
	require.Contains(t, code, "req: Optional[Union[sdkFuncRelevanceFashionFbtReq, Dict[str, Any]]] = None,")
	require.Contains(t, code, "select_results: Optional[Callable[[sdkFuncRelevanceFashionFbtReq, sdkFuncRelevanceFashionFbtPreSelect], Union[sdkFuncRelevanceFashionFbtPostSelect, sdkFuncRelevanceFashionFbtSelected]]] = None,")
	require.Contains(t, code, "opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
	require.Contains(t, code, ") -> sdkFuncRelevanceFashionFbtOutput:")
	require.Contains(t, code, "infer = services._infer()")
	require.Contains(t, code, "infer.run({")
	require.Contains(t, code, "\"model_name\": \"relevance-fashion-fbt\",")
	require.Contains(t, code, "\"event_table\": \"relevance-fashion-infer-event-fbt\",")
	require.Contains(t, code, "return infer.select_results({")
	require.Contains(t, code, "\"select_results\": select_results,")
	require.Contains(t, code, "def sample() -> Dict[str, Any]:")
}

func TestUnitWriteInferClassPy(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.AllInferFuncs()
	require.NotEmpty(t, funcs)

	parser := forgesdkfunc.New(forgepyschema.NewSdk())
	parsed := forgeinfer.ParseInferFuncsPy(ctx, parser, funcs)
	require.Len(t, parsed, 1)

	code := forgeinfer.WriteInferClassPy(ctx, parsed)
	require.Contains(t, code, "class InferQueries:")
	require.Contains(t, code, "def __init__(self, services: Any) -> None:")
	require.Contains(t, code, "def relevance_fashion_fbt(")
	require.Contains(t, code, "select_results: Optional[Callable[[sdkFuncRelevanceFashionFbtReq, sdkFuncRelevanceFashionFbtPreSelect], Union[sdkFuncRelevanceFashionFbtPostSelect, sdkFuncRelevanceFashionFbtSelected]]] = None,")
	require.Contains(t, code, "infer = self._services._infer()")
	require.Contains(t, code, "infer.select_results({")
}
