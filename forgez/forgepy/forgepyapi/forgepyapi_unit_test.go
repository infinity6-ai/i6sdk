package forgepyapi_test

import (
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyapi"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitFractionSample(t *testing.T) {
	ctx := t.Context()
	api := routezsamplefraction.NewService().Api()
	actual := forgepyapi.NewSdk().ParseApi(ctx, api)
	require.NotNil(t, actual)
	require.Equal(t, "sample-fraction", actual.Spec.Id)
	require.Equal(t, "apiSampleFraction", actual.Spec.CamelId)
	require.Equal(t, "POST", actual.Spec.Method)
	require.Equal(t, "/api/gox/routez/sample/fraction/{numerator}/{denominator}", actual.Spec.Path)
}

func TestUnitAllApis(t *testing.T) {
	ctx := t.Context()
	apis := sdkspecz.Apis()
	require.NotEmpty(t, apis)
	for _, api := range apis {
		expected := forgepyapi.NewSdk().ParseApi(ctx, api)
		require.NotNil(t, expected)
		require.Equal(t, api.ApiSpec().Id, expected.Spec.Id)
		require.NotEmpty(t, expected.Spec.CamelId)
		require.Equal(t, api.ApiSpec().Method, expected.Spec.Method)
		require.Equal(t, api.ApiSpec().Path, expected.Spec.Path)
	}
}

func TestUnitWriteEndpointFile(t *testing.T) {
	ctx := t.Context()
	api := forgepyapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())

	code := forgepyapi.WriteEndpointFile(ctx, api)
	require.Contains(t, code, "def call(")
	require.Contains(t, code, "services: Any,")
	require.Contains(t, code, "req: Optional[Union[apiSampleFractionReq, Dict[str, Any]]] = None,")
	require.Contains(t, code, "opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
	require.Contains(t, code, ") -> Resp[apiSampleFractionRespPayload]:")
	require.Contains(t, code, "services._invoker().invoke_result(**invoke_kwargs)")
	require.Contains(t, code, "def sample() -> Dict[str, Any]:")
	require.Contains(t, code, "\"denominator\": 0")
	require.Contains(t, code, "\"numerator\": 0")
}

func TestUnitWriteGroupPackage(t *testing.T) {
	ctx := t.Context()
	api := forgepyapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())

	code := forgepyapi.WriteGroupPackage(ctx, "dummy", []*apispecz.Api{api})
	require.Contains(t, code, "from . import sample_fraction")
	require.Contains(t, code, "class DummyApiSamples:")
	require.Contains(t, code, "def sample_fraction(self) -> Dict[str, Any]:")
	require.Contains(t, code, "return sample_fraction.sample()")
	require.Contains(t, code, "class DummyApis:")
	require.Contains(t, code, "def sample_fraction(")
	require.Contains(t, code, "return sample_fraction.call(self._services, req=req, opts=opts)")
	require.Contains(t, code, "__all__ = [\"DummyApis\", \"DummyApiSamples\"]")
}

func TestUnitWriteRootAggregator(t *testing.T) {
	ctx := t.Context()
	api := forgepyapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())

	code := forgepyapi.WriteRootAggregator(ctx, []*apispecz.Api{api})
	require.Contains(t, code, "from .dummy import DummyApis, DummyApiSamples")
	require.Contains(t, code, "class ApiSamples:")
	require.Contains(t, code, "self.dummy = DummyApiSamples()")
	require.Contains(t, code, "def sample_fraction(self) -> Dict[str, Any]:")
	require.Contains(t, code, "return self.dummy.sample_fraction()")
	require.Contains(t, code, "class Apis:")
	require.Contains(t, code, "self.dummy = DummyApis(services)")
	require.Contains(t, code, "def sample_fraction(")
	require.Contains(t, code, "return self.dummy.sample_fraction(req=req, opts=opts)")
}
