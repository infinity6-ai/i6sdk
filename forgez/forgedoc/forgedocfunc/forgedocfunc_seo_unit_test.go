package forgedocfunc_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitPageSeo(t *testing.T) {
	ctx := context.Background()
	fn := forgesdkfunc.New(forgejsschema.NewSdk()).ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
	page, err := forgedocfunc.RenderPage(ctx, `{{name}}|{{canonical}}`, fn, "relevance", &forgedocfields.Collector{}, "", "")
	require.NoError(t, err)
	require.Equal(t, "Get Bought Together|__i6_docsbaseurl__/docfuncs/relevance/relevance-fashion-fbt.html", page)
}
