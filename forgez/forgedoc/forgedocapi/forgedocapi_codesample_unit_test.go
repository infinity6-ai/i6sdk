package forgedocapi_test

import (
	"context"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/stretchr/testify/require"
)

func TestUnitCodeSample(t *testing.T) {
	ctx := context.Background()
	api := apispecz.New(forgejsschema.NewSdk()).ParseApi(ctx, &dszapidomainsolutionget.Api{})
	const sample = "<section id=\"code-sample\">SAMPLE</section>"

	t.Run("content places the code sample after the description", func(t *testing.T) {
		html := forgedocapi.RenderContent(ctx, api, "dataset", &forgedocfields.Collector{}, sample)
		desc := strings.Index(html, "<section id=\"description\">")
		code := strings.Index(html, sample)
		params := strings.Index(html, "<section id=\"parameters\">")
		require.Greater(t, desc, -1)
		require.Greater(t, code, desc)
		require.Greater(t, params, code)
	})

	t.Run("no code sample section when empty", func(t *testing.T) {
		html := forgedocapi.RenderContent(ctx, api, "dataset", &forgedocfields.Collector{}, "")
		require.NotContains(t, html, "code-sample")
	})

	t.Run("code_sample placeholder", func(t *testing.T) {
		page, err := forgedocapi.RenderPage(ctx, "<main>{{code_sample}}</main>", api, "dataset", &forgedocfields.Collector{}, "", sample)
		require.NoError(t, err)
		require.Equal(t, "<main>"+sample+"</main>", page)
	})
}
