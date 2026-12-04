package forgedocbundle_test

import (
	"context"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFilesCodeSample(t *testing.T) {
	ctx := context.Background()
	schemaParser := forgejsschema.NewSdk()
	api := apispecz.New(schemaParser).ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := moldsdkfunc.New(schemaParser).ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	t.Run("pages get a code sample, the index gets the setup", func(t *testing.T) {
		files, _, err := forgedocbundle.WriteFiles(ctx, forgedocbundle.Options{
			Apis:     []*apispecz.Api{api},
			SdkFuncs: []*moldsdkfunc.SdkFunc{fn},
		})
		require.NoError(t, err)
		require.Contains(t, files[filepath.Join("docapis", "dataset", "sample-fraction.html")], "sdk.apis.dataset.sampleFraction(req)")
		require.Contains(t, files[filepath.Join("docapis", "dataset", "sample-fraction.html")], "client.apis.dataset.sample_fraction(req)")
		require.Contains(t, files[filepath.Join("docfuncs", "relevance", "relevance-fashion-fbt.html")], "sdk.funcs.relevance.fashionFbtV1(req)")
		require.Contains(t, files["index.html"], "<section id=\"setup-sample\" class=\"code-sample\">")
		require.Contains(t, files["index.html"], "const sdk = new Sdk();")
		require.Contains(t, files[filepath.Join("docapis", "dataset", "sample-fraction.html")], `data-lang="curl"`)
		require.Contains(t, files[filepath.Join("docapis", "dataset", "sample-fraction.html")], `data-lang="http"`)
		require.NotContains(t, files[filepath.Join("docfuncs", "relevance", "relevance-fashion-fbt.html")], `data-lang="curl"`)
		require.NotContains(t, files["index.html"], `data-lang="curl"`)
	})

	t.Run("an api without a group fails the build", func(t *testing.T) {
		_, _, err := forgedocbundle.WriteFiles(ctx, forgedocbundle.Options{
			Apis: []*apispecz.Api{{Spec: apispecz.ApiSpec{Id: "no-such-api", CamelId: "apiNoSuchApi", Method: "GET", Path: "/x"}}},
		})
		require.ErrorContains(t, err, "api no-such-api: no group in sdkspecz")
	})
}
