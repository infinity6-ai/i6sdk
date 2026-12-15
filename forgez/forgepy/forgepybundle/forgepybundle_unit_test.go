package forgepybundle_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepybundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFiles(t *testing.T) {
	ctx := t.Context()
	api := forgepyapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgepysdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	files := forgepybundle.WriteFiles(ctx, forgepybundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*forgesdkfunc.SdkFunc{fn},
	})

	require.Contains(t, files, "types/__init__.py")
	require.NotContains(t, files, "types/base.py")
	require.NotContains(t, files, "types.py")
	require.Contains(t, files, "apis/__init__.py")
	require.NotContains(t, files, "apis.py")
	require.Contains(t, files, "sdkfuncs/__init__.py")
	require.NotContains(t, files, "sdkfuncs.py")
	require.Contains(t, files, "__init__.py")

	require.Contains(t, files["types/__init__.py"], "class ServiceOptions(TypedDict, total=False):")
	require.Contains(t, files["apis/__init__.py"], "class Apis:")
	require.Contains(t, files["apis/__init__.py"], "def sample_fraction(")
	require.Contains(t, files["sdkfuncs/__init__.py"], "\"Product\"")
	require.Contains(t, files["sdkfuncs/__init__.py"], "\"RelevanceFuncs\"")
	require.Contains(t, files["__init__.py"], "\"Apis\"")
	require.Contains(t, files["__init__.py"], "\"Product\"")
	require.Contains(t, files["__init__.py"], "\"RelevanceFuncs\"")
	require.NotContains(t, files["__init__.py"], "\"SdkFuncs\"")
}

func TestUnitWriteDir(t *testing.T) {
	ctx := t.Context()
	tmpDir, err := os.MkdirTemp("", "forgepybundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	api := forgepyapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgepysdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	err = forgepybundle.WriteDir(ctx, tmpDir, forgepybundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*forgesdkfunc.SdkFunc{fn},
	})
	require.NoError(t, err)

	for _, name := range []string{"types/__init__.py", "apis/__init__.py", "sdkfuncs/__init__.py", "__init__.py"} {
		path := filepath.Join(tmpDir, name)
		content, err := os.ReadFile(path)
		require.NoError(t, err)
		require.NotEmpty(t, content)
	}

	for _, deadName := range []string{"types.py", "types/base.py", "apis.py", "sdkfuncs.py"} {
		path := filepath.Join(tmpDir, deadName)
		_, err := os.Stat(path)
		require.True(t, os.IsNotExist(err), "dead duplicate file should not exist: "+deadName)
	}
}

func TestUnitWriteDirCleansStaleFiles(t *testing.T) {
	ctx := t.Context()
	tmpDir, err := os.MkdirTemp("", "forgepybundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	// Pre-populate stale files inside known targets
	staleApiPath := filepath.Join(tmpDir, "apis", "stale_endpoint.py")
	require.NoError(t, os.MkdirAll(filepath.Dir(staleApiPath), 0755))
	require.NoError(t, os.WriteFile(staleApiPath, []byte("# stale"), 0644))

	api := forgepyapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := forgepysdkfunc.NewSdk().ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	err = forgepybundle.WriteDir(ctx, tmpDir, forgepybundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*forgesdkfunc.SdkFunc{fn},
	})
	require.NoError(t, err)

	// Verify stale endpoint inside apis was evicted
	_, err = os.Stat(staleApiPath)
	require.True(t, os.IsNotExist(err), "stale file inside apis/ should be evicted")
}
