package forgejsbundle_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFiles(t *testing.T) {
	ctx := t.Context()
	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	files := forgejsbundle.WriteFiles(ctx, forgejsbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*forgesdkfunc.SdkFunc{fn},
	})

	require.Contains(t, files, "types/typedefs.js")
	require.Contains(t, files, "config.js")
	require.Contains(t, files, "sdkapis.js")

	require.Contains(t, files["types/typedefs.js"], "@typedef {import(\"../services/services.js\").Services} Services")
	require.Contains(t, files["sdkapis.js"], "export * from \"./apis/index.js\";")
	require.Contains(t, files["sdkapis.js"], "export * from \"./sdkfuncs/index.js\";")
	require.Contains(t, files["apis/index.js"], "class Apis")
	require.Contains(t, files["apis/index.js"], "sampleFraction")
	require.Contains(t, files["sdkfuncs/index.js"], "export class Product")
	require.Contains(t, files["sdkfuncs/index.js"], "RelevanceFuncs")
	require.NotContains(t, files["sdkfuncs/index.js"], "class SdkFuncs")
	require.Contains(t, files["sdkfuncs/relevance/index.js"], "fashionFbtV1")
}

func TestUnitWriteDir(t *testing.T) {
	ctx := t.Context()
	tmpDir, err := os.MkdirTemp("", "forgejsbundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	err = forgejsbundle.WriteDir(ctx, tmpDir, forgejsbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*forgesdkfunc.SdkFunc{fn},
	})
	require.NoError(t, err)

	_, err = os.Stat(tmpDir + "/types/typedefs.js")
	require.NoError(t, err)
	_, err = os.Stat(tmpDir + "/sdkapis.js")
	require.NoError(t, err)
}

func TestUnitWriteDirCleansStaleFiles(t *testing.T) {
	ctx := t.Context()
	tmpDir, err := os.MkdirTemp("", "forgejsbundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	// Pre-populate stale files inside known targets
	staleApiPath := tmpDir + "/apis/stale_endpoint.js"
	require.NoError(t, os.MkdirAll(tmpDir+"/apis", 0755))
	require.NoError(t, os.WriteFile(staleApiPath, []byte("// stale"), 0644))

	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgejssdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	err = forgejsbundle.WriteDir(ctx, tmpDir, forgejsbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*forgesdkfunc.SdkFunc{fn},
	})
	require.NoError(t, err)

	// Verify stale endpoint inside apis was evicted
	_, err = os.Stat(staleApiPath)
	require.True(t, os.IsNotExist(err), "stale file inside apis/ should be evicted")
}
