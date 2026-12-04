package forgejsbundle_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFiles(t *testing.T) {
	ctx := t.Context()
	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	files := forgejsbundle.WriteFiles(ctx, forgejsbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*moldsdkfunc.SdkFunc{fn},
	})

	require.Contains(t, files, "types/typedefs.js")
	require.Contains(t, files, "config.js")
	require.Contains(t, files, "sdkapis.js")

	require.Contains(t, files["types/typedefs.js"], "@typedef {import(\"../services/services.js\").Services} Services")
	require.Contains(t, files["sdkapis.js"], "class Apis")
	require.Contains(t, files["sdkapis.js"], "sampleFraction")
	require.Contains(t, files["sdkapis.js"], "class SdkFuncs")
	require.Contains(t, files["sdkapis.js"], "relevanceFashionFbtV1")
	require.Contains(t, files["sdkapis.js"], "fashionFbtV1")
}

func TestUnitWriteDir(t *testing.T) {
	ctx := t.Context()
	tmpDir, err := os.MkdirTemp("", "forgejsbundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	err = forgejsbundle.WriteDir(ctx, tmpDir, forgejsbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*moldsdkfunc.SdkFunc{fn},
	})
	require.NoError(t, err)

	_, err = os.Stat(tmpDir + "/types/typedefs.js")
	require.NoError(t, err)
	_, err = os.Stat(tmpDir + "/sdkapis.js")
	require.NoError(t, err)
}
