package forgedocbundle_test

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitSearchIndex(t *testing.T) {
	ctx := context.Background()
	schemaParser := forgejsschema.NewSdk()
	api := apispecz.New(schemaParser).ParseApi(ctx, &dszapidomainsolutionget.Api{})
	fn := forgesdkfunc.New(schemaParser).ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})
	opts := forgedocbundle.Options{Apis: []*apispecz.Api{api}, SdkFuncs: []*forgesdkfunc.SdkFunc{fn}}

	entries := forgedocbundle.SearchIndex(opts)

	require.Contains(t, entries, forgedocbundle.SearchEntry{
		Title: "dataset-domain-get", Kind: "API", Url: "docapis/dataset/dataset-domain-get.html", Context: "dataset",
		Text: "Retrieves the solution domain for a store within a dataset.",
	})
	require.Contains(t, entries, forgedocbundle.SearchEntry{
		Title: "store_id", Kind: "Field", Url: "docapis/dataset/dataset-domain-get.html#parameters", Context: "dataset-domain-get",
		Text: "Store ID to query.",
	})
	require.Contains(t, entries, forgedocbundle.SearchEntry{
		Title: "solutions[].domain", Kind: "Field", Url: "docapis/dataset/dataset-domain-get.html#response-body", Context: "dataset-domain-get",
		Text: "Business domain the solution runs on for the store, such as fashion.",
	})

	var fnPage, fnInput, fnParams bool
	for _, e := range entries {
		if (e.Kind == "Solution" || e.Kind == "Function") && e.Title == "relevance-fashion-fbt" && e.Url == "docfuncs/relevance/relevance-fashion-fbt.html" && e.Context == "relevance" {
			fnPage = true
		}
		if e.Kind == "Field" && e.Title == "dataset" && e.Url == "docfuncs/relevance/relevance-fashion-fbt.html#input" {
			fnInput = true
		}
		if e.Kind == "Field" && e.Title == "skus[].sku_id" && e.Url == "docfuncs/relevance/relevance-fashion-fbt.html#params" {
			fnParams = true
		}
	}
	require.True(t, fnPage, "solution page entry")
	require.True(t, fnInput, "function input field entry")
	require.True(t, fnParams, "function params field entry")

	t.Run("search.json is written with the short field names search.js reads", func(t *testing.T) {
		files, _, err := forgedocbundle.WriteFiles(ctx, opts)
		require.NoError(t, err)
		var raw []map[string]string
		require.NoError(t, json.Unmarshal([]byte(files["search.json"]), &raw))
		require.Equal(t, map[string]string{
			"t": "dataset-domain-get", "k": "API", "u": "docapis/dataset/dataset-domain-get.html", "c": "dataset",
			"d": "Retrieves the solution domain for a store within a dataset.",
		}, raw[0])
	})
}
