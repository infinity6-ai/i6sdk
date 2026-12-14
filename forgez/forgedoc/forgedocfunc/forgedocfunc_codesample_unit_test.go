package forgedocfunc_test

import (
	"context"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitCodeSample(t *testing.T) {
	ctx := context.Background()
	fn := forgesdkfunc.New(forgejsschema.NewSdk()).ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})
	if fn.Spec.Desc == nil {
		fn.Spec.Desc = &schemaz.Desc{Summary: "Infers SKUs frequently bought together."}
	}
	const sample = "<section id=\"code-sample\">SAMPLE</section>"

	t.Run("content places the code sample after the description", func(t *testing.T) {
		html := forgedocfunc.RenderContent(ctx, fn, "relevance", &forgedocfields.Collector{}, sample)
		desc := strings.Index(html, "<section id=\"description\">")
		code := strings.Index(html, sample)
		input := strings.Index(html, "<section id=\"input\">")
		require.Greater(t, desc, -1)
		require.Greater(t, code, desc)
		require.Greater(t, input, code)
	})

	t.Run("no code sample section when empty", func(t *testing.T) {
		html := forgedocfunc.RenderContent(ctx, fn, "relevance", &forgedocfields.Collector{}, "")
		require.NotContains(t, html, "code-sample")
	})

	t.Run("code_sample placeholder", func(t *testing.T) {
		page, err := forgedocfunc.RenderPage(ctx, "<main>{{code_sample}}</main>", fn, "relevance", &forgedocfields.Collector{}, "", sample)
		require.NoError(t, err)
		require.Equal(t, "<main>"+sample+"</main>", page)
	})
}
