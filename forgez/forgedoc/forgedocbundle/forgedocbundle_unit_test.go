package forgedocbundle_test

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteFiles(t *testing.T) {
	ctx := context.Background()
	schemaParser := forgejsschema.NewSdk()
	apiParser := apispecz.New(schemaParser)
	funcParser := moldsdkfunc.New(schemaParser)

	api := apiParser.ParseApi(ctx, &dszapidomainsolutionget.Api{})
	sampleApi := apiParser.ParseApi(ctx, routezsamplefraction.NewService().Api())
	fn := funcParser.ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	type testScenario struct {
		opts         forgedocbundle.Options
		expectedKeys []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		files, _, err := forgedocbundle.WriteFiles(ctx, s.opts)
		require.NoError(t, err)
		require.NotEmpty(t, files)

		for _, key := range s.expectedKeys {
			content, ok := files[key]
			require.True(t, ok, "expected file %q in result map", key)
			require.Contains(t, content, "<!DOCTYPE html>")
		}
	}

	t.Run("Generates 1:1 api and func files with default templates", func(t *testing.T) {
		check(t, testScenario{
			opts: forgedocbundle.Options{
				Apis:     []*apispecz.Api{api, sampleApi},
				SdkFuncs: []*moldsdkfunc.SdkFunc{fn},
			},
			expectedKeys: []string{
				filepath.Join("docapis", "dataset", "dataset-domain-get.html"),
				filepath.Join("docapis", "dataset", "sample-fraction.html"),
				filepath.Join("docfuncs", "relevance", "relevance-fashion-fbt.html"),
				"index.html",
			},
		})
	})
}

func TestUnitWriteFilesWarnings(t *testing.T) {
	ctx := context.Background()
	api := apispecz.New(forgejsschema.NewSdk()).ParseApi(ctx, &dszapidomainsolutionget.Api{})

	_, warnings, err := forgedocbundle.WriteFiles(ctx, forgedocbundle.Options{Apis: []*apispecz.Api{api}})
	require.NoError(t, err)
	require.Contains(t, warnings, "missing summary: api dataset-domain-get response: solutions[].domain")
}

func TestUnitWriteDir(t *testing.T) {
	ctx := context.Background()
	schemaParser := forgejsschema.NewSdk()
	apiParser := apispecz.New(schemaParser)
	funcParser := moldsdkfunc.New(schemaParser)

	api := apiParser.ParseApi(ctx, &dszapidomainsolutionget.Api{})
	fn := funcParser.ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})

	tmpDir, err := os.MkdirTemp("", "forgedocbundle_test_*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	err = forgedocbundle.WriteDir(ctx, tmpDir, forgedocbundle.Options{
		Apis:     []*apispecz.Api{api},
		SdkFuncs: []*moldsdkfunc.SdkFunc{fn},
	})
	require.NoError(t, err)

	apiFile := filepath.Join(tmpDir, "docapis", "dataset", "dataset-domain-get.html")
	require.FileExists(t, apiFile)
	data, err := os.ReadFile(apiFile)
	require.NoError(t, err)
	require.Contains(t, string(data), "dataset-domain-get")
	require.Contains(t, string(data), "<article class=\"api-doc\">")
	require.Contains(t, string(data), `<nav class="sidebar">`)
	require.Contains(t, string(data), `<link rel="stylesheet" href="/sdkdocs/docs.css">`)
	require.Contains(t, string(data), `<a class="active" href="/sdkdocs/docapis/dataset/dataset-domain-get.html">`)
	require.Contains(t, string(data), `<a href="/sdkdocs/docfuncs/relevance/relevance-fashion-fbt.html">`)

	indexFile := filepath.Join(tmpDir, "index.html")
	require.FileExists(t, indexFile)
	data, err = os.ReadFile(indexFile)
	require.NoError(t, err)
	require.Contains(t, string(data), "Infinity6 SDK Documentation")
	require.Contains(t, string(data), `<a class="home active" href="/sdkdocs/index.html">`)
	require.Contains(t, string(data), `<h3>dataset</h3>`)
	require.Contains(t, string(data), `<a href="/sdkdocs/docapis/dataset/dataset-domain-get.html"><code>dataset-domain-get</code></a>`)

	funcFile := filepath.Join(tmpDir, "docfuncs", "relevance", "relevance-fashion-fbt.html")
	require.FileExists(t, funcFile)
	data, err = os.ReadFile(funcFile)
	require.NoError(t, err)
	require.Contains(t, string(data), "relevance-fashion-fbt")
	require.Contains(t, string(data), "<article class=\"func-doc\">")
}
