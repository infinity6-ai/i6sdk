package forgepygranular_test

import (
	"fmt"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepygranular"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitGeneratePathParity(t *testing.T) {
	ctx := t.Context()

	schemaParser := forgepyschema.NewSdk()
	apiParser := apispecz.New(schemaParser)
	sdkFuncParser := forgesdkfunc.New(schemaParser)

	apis := sdkspecz.Apis()
	parsedApis := apiParser.ParseApis(ctx, apis)

	var parsedFuncs []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseDashFunc(ctx, fn))
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseInferFunc(ctx, fn))
	}

	files := forgepygranular.Generate(ctx, parsedApis.Apis, parsedFuncs, typeastz.Typedefs{}, nil)

	// Verify for every API that its generated file path equals apis/<group>/<MethodName>.py
	for _, api := range parsedApis.Apis {
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		if grp == "" {
			grp = "misc"
		}
		expectedPath := fmt.Sprintf("apis/%s/%s.py", grp, forgepyapi.MethodName(api))
		require.Contains(t, files, expectedPath, "API file path must match forgepyapi.MethodName")
	}

	// Verify for every SdkFunc that its generated file path equals sdkfuncs/<group>/<MethodName>.py
	for _, fn := range parsedFuncs {
		grp, ok := sdkspecz.FindDashFuncGroup(fn.Spec.Id)
		if !ok {
			grp, ok = sdkspecz.FindInferFuncGroup(fn.Spec.Id)
		}
		if !ok || grp == "" {
			grp = "relevance"
		}
		expectedPath := fmt.Sprintf("sdkfuncs/%s/%s.py", grp, forgepysdkfunc.MethodName(fn))
		require.Contains(t, files, expectedPath, "SdkFunc file path must match forgepysdkfunc.MethodName")
	}
}

func TestUnitRootInitDataDriven(t *testing.T) {
	ctx := t.Context()

	schemaParser := forgepyschema.NewSdk()
	apiParser := apispecz.New(schemaParser)
	sdkFuncParser := forgesdkfunc.New(schemaParser)

	apis := sdkspecz.Apis()
	parsedApis := apiParser.ParseApis(ctx, apis)

	var parsedFuncs []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseDashFunc(ctx, fn))
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseInferFunc(ctx, fn))
	}

	files := forgepygranular.Generate(ctx, parsedApis.Apis, parsedFuncs, typeastz.Typedefs{}, nil)

	rootInit, ok := files["__init__.py"]
	require.True(t, ok, "root __init__.py must be present")

	// Dynamic exports for dummy
	require.Contains(t, rootInit, "DummyApis,")
	require.Contains(t, rootInit, "DummyApiSamples,")
	require.Contains(t, rootInit, "\"DummyApis\",")
	require.Contains(t, rootInit, "\"DummyApiSamples\",")

	// Dynamic exports for funcs
	require.Contains(t, rootInit, "RelevanceFuncs,")
}
