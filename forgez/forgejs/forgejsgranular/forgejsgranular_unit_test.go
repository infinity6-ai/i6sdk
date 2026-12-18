package forgejsgranular_test

import (
	"fmt"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsgranular"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitFilePathsMatchMethodNames(t *testing.T) {
	ctx := t.Context()
	sdkApi := forgejsapi.NewSdk()
	var parsedApis []*apispecz.Api
	for _, a := range sdkspecz.Apis() {
		parsedApis = append(parsedApis, sdkApi.ParseApi(ctx, a))
	}

	sdkFunc := forgejssdkfunc.NewSdk()
	var parsedFuncs []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		parsedFuncs = append(parsedFuncs, sdkFunc.ParseDashFunc(ctx, fn))
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		parsedFuncs = append(parsedFuncs, sdkFunc.ParseInferFunc(ctx, fn))
	}

	files := forgejsgranular.Generate(ctx, parsedApis, parsedFuncs, typeastz.Typedefs{}, nil)

	// Verify for every API that its generated file path equals apis/<group>/<MethodName>.js
	for _, api := range parsedApis {
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		if grp == "" {
			grp = "misc"
		}
		expectedPath := fmt.Sprintf("apis/%s/%s.js", grp, forgejsapi.MethodName(api))
		require.Contains(t, files, expectedPath, "API file path must match forgejsapi.MethodName")
	}

	// Verify for every SdkFunc that its generated file path equals sdkfuncs/<group>/<MethodName>.js
	for _, fn := range parsedFuncs {
		grp, ok := sdkspecz.FindDashFuncGroup(fn.Spec.Id)
		if !ok {
			grp, ok = sdkspecz.FindInferFuncGroup(fn.Spec.Id)
		}
		if !ok || grp == "" {
			grp = "relevance"
		}
		expectedPath := fmt.Sprintf("sdkfuncs/%s/%s.js", grp, forgejssdkfunc.MethodName(fn))
		require.Contains(t, files, expectedPath, "SdkFunc file path must match forgejssdkfunc.MethodName")
	}
}
