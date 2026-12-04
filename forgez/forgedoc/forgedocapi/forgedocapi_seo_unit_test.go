package forgedocapi_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/stretchr/testify/require"
)

func TestUnitPageSeo(t *testing.T) {
	ctx := context.Background()
	api := apispecz.New(forgejsschema.NewSdk()).ParseApi(ctx, &dszapidomainsolutionget.Api{})
	page, err := forgedocapi.RenderPage(ctx, `{{title}}|{{name}}|{{meta_description}}|{{canonical}}`, api, "dataset", &forgedocfields.Collector{}, "", "")
	require.NoError(t, err)
	require.Equal(t, "Get Store Solution Domain – dataset API | infinity6 SDK Reference"+
		"|Get Store Solution Domain"+
		"|Retrieves the solution domain for a store within a dataset."+
		"|__i6_docsbaseurl__/docapis/dataset/dataset-domain-get.html", page)
}
