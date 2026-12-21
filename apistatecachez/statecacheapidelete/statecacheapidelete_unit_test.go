package statecacheapidelete_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapidelete"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheDeleteApi(t *testing.T) {
	api := &statecacheapidelete.Api{
		Req: &statecacheapidelete.Req{
			Params: &statecacheapidelete.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    "cache-1",
			},
			Query: &statecacheapidelete.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
			Payload: &statecacheapidelete.ReqPayload{
				Ids: []string{"row-1", "row-2"},
			},
		},
		Resp: &statecacheapidelete.Resp{
			Payload: &statecacheapidelete.RespPayload{
				Success: true,
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapidelete.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.Equal(t, api.Req.Payload.Ids, apiCopy.Req.Payload.Ids)
	require.True(t, apiCopy.Resp.Payload.Success)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-delete", spec.Id)
	require.Equal(t, "Delete Rows from State Cache", spec.Desc().Name)
}
