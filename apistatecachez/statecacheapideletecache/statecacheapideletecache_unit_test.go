package statecacheapideletecache_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapideletecache"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheDeleteCacheApi(t *testing.T) {
	api := &statecacheapideletecache.Api{
		Req: &statecacheapideletecache.Req{
			Params: &statecacheapideletecache.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    statecachename.MustParse("cache-1"),
			},
			Query: &statecacheapideletecache.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
		},
		Resp: &statecacheapideletecache.Resp{
			Payload: &statecacheapideletecache.RespPayload{
				Success: true,
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapideletecache.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.True(t, apiCopy.Resp.Payload.Success)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-delete-cache", spec.Id)
	require.Equal(t, "Delete State Cache", spec.Desc().Name)
}
