package dszapistorecreate_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistorecreate"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/stretchr/testify/require"
)

func TestUnitDszCreateStoreApi(t *testing.T) {
	api := &dszapistorecreate.Api{
		Req: &dszapistorecreate.Req{
			Params: &dszapistorecreate.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &dszapistorecreate.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)

	spec := api.ApiSpec()
	require.Equal(t, "dataset-store-create", spec.Id)

	t.Run("Parse body JSON into ReqBody", func(t *testing.T) {
		testApi := &dszapistorecreate.Api{}
		refs := testApi.ApiDataRefs()
		bodyJson := `{"store":{"id":"teste1","name":"Teste1","solution_domains":["relevance_fashion"]}}`
		_, err := jsonz.Parse([]byte(bodyJson), refs.ReqBody)
		require.NoError(t, err)
		require.NotNil(t, testApi.Req)
		require.NotNil(t, testApi.Req.Payload)
		t.Logf("Store: %+v", testApi.Req.Payload.Store)
		require.NotEmpty(t, testApi.Req.Payload.Store.SolutionDomains)

		formatted, err := jsonz.FormatBytes(refs.ReqBody)
		require.NoError(t, err)
		t.Logf("Formatted: %s", string(formatted))
	})
}
