package forgejsbundle_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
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
		SdkModel: &moldsdk.SdkModel{},
	})

	require.Contains(t, files, "types/index.js")
	require.Contains(t, files, "wrap.js")
	require.Contains(t, files, "index.js")
	require.Contains(t, files, "config.js")
	require.NotContains(t, files, "sdkapis.js")
	require.Contains(t, files, "apis/dummy/sampleFraction.js")
	require.Contains(t, files, "sdkfuncs/relevance/fashionFbtV1.js")

	require.Contains(t, files["types/index.js"], "@typedef {import(\"../../services/services.js\").Services} Services")
	require.NotContains(t, files["types/index.js"], "export ")
	require.Contains(t, files["wrap.js"], "export function _wrapCallable(instance) {")
	require.Contains(t, files["config.js"], "@typedef {Object} SdkConfig")
	require.Contains(t, files["index.js"], "export * from \"./config.js\";")
	require.Contains(t, files["index.js"], "export * from \"./apis/index.js\";")
	require.Contains(t, files["index.js"], "export * from \"./sdkfuncs/index.js\";")
	require.Contains(t, files["apis/index.js"], "export class Apis {")
	require.Contains(t, files["apis/index.js"], "sampleFraction")
	require.Contains(t, files["sdkfuncs/index.js"], "export class SdkFuncs {")
	require.Contains(t, files["sdkfuncs/index.js"], "relevanceFashionFbtV1")
}

func TestUnitWriteDir(t *testing.T) {
	ctx := t.Context()
	tmpDir, err := os.MkdirTemp("", "forgejsbundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	// Files of a previous generate are removed; other files in the folder stay.
	require.NoError(t, os.MkdirAll(tmpDir+"/apis/dummy", 0o755))
	require.NoError(t, os.WriteFile(tmpDir+"/apis/dummy/oldName.js", []byte("old"), 0o644))
	require.NoError(t, os.WriteFile(tmpDir+"/sdkapis.js", []byte("old"), 0o644))
	require.NoError(t, os.WriteFile(tmpDir+"/keep.txt", []byte("keep"), 0o644))

	err = forgejsbundle.WriteDir(ctx, tmpDir, forgejsbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*moldsdkfunc.SdkFunc{fn},
		SdkModel: &moldsdk.SdkModel{},
	})
	require.NoError(t, err)

	_, err = os.Stat(tmpDir + "/types/index.js")
	require.NoError(t, err)
	_, err = os.Stat(tmpDir + "/index.js")
	require.NoError(t, err)
	_, err = os.Stat(tmpDir + "/apis/dummy/sampleFraction.js")
	require.NoError(t, err)
	_, err = os.Stat(tmpDir + "/apis/dummy/oldName.js")
	require.True(t, os.IsNotExist(err))
	_, err = os.Stat(tmpDir + "/sdkapis.js")
	require.True(t, os.IsNotExist(err))
	_, err = os.Stat(tmpDir + "/keep.txt")
	require.NoError(t, err)
}
