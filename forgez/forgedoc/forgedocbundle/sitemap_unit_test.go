package forgedocbundle_test

import (
	"context"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitSitemap(t *testing.T) {
	var n forgedocnav.Nav
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "a&b", Href: forgedocnav.ApiHref("dataset", "a&b")})
	n.Add("Functions", "auth", forgedocnav.Item{Id: "auth-me", Href: forgedocnav.FuncHref("auth", "auth-me")})
	require.Equal(t, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>__i6_docsbaseurl__/index.html</loc>
  </url>
  <url>
    <loc>__i6_docsbaseurl__/docapis/dataset/a&amp;b.html</loc>
  </url>
  <url>
    <loc>__i6_docsbaseurl__/docfuncs/auth/auth-me.html</loc>
  </url>
</urlset>
`, forgedocbundle.Sitemap(n))
}

func TestUnitWriteFilesSeo(t *testing.T) {
	ctx := context.Background()
	schemaParser := forgejsschema.NewSdk()
	api := apispecz.New(schemaParser).ParseApi(ctx, &dszapidomainsolutionget.Api{})
	fn := forgesdkfunc.New(schemaParser).ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})
	files, _, err := forgedocbundle.WriteFiles(ctx, forgedocbundle.Options{Apis: []*apispecz.Api{api}, SdkFuncs: []*forgesdkfunc.SdkFunc{fn}})
	require.NoError(t, err)

	apiPage := files[filepath.Join("docapis", "dataset", "dataset-domain-get.html")]
	require.Contains(t, apiPage, `<meta name="description" content="Retrieves the solution domain for a store within a dataset.">`)
	require.Contains(t, apiPage, `<link rel="canonical" href="__i6_docsbaseurl__/docapis/dataset/dataset-domain-get.html">`)
	require.Contains(t, apiPage, `<div class="call-path"><code>dataset-domain-get</code></div>`)
	require.Contains(t, apiPage, `<h1 class="method-title">Get Store Solution Domain</h1>`)

	index := files["index.html"]
	require.Contains(t, index, `<meta name="description" content="Reference for every API and SDK function`)
	require.Contains(t, index, `<link rel="canonical" href="__i6_docsbaseurl__/index.html">`)

	require.Equal(t, 3, strings.Count(files["sitemap.xml"], "<url>"), "index, api and function")
}
