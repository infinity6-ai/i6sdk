package statecacheapilist_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapilist"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheListApi(t *testing.T) {
	api := &statecacheapilist.Api{
		Req: &statecacheapilist.Req{
			Params: &statecacheapilist.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
			},
			Query: &statecacheapilist.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
		},
		Resp: &statecacheapilist.Resp{
			Payload: &statecacheapilist.RespPayload{
				Caches: []statecacheapilist.StateCacheInfo{
					{ID: "myds-store-1-cache-1", MaxRows: 100, MaxRowSize: 1024},
				},
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapilist.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.Len(t, apiCopy.Resp.Payload.Caches, 1)
	require.Equal(t, 1024, apiCopy.Resp.Payload.Caches[0].MaxRowSize)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-list", spec.Id)
	require.Equal(t, "List State Caches", spec.Desc().Name)
}
