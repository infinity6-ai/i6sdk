package statecacheapiinit_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiinit"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheInitApi(t *testing.T) {
	api := &statecacheapiinit.Api{
		Req: &statecacheapiinit.Req{
			Params: &statecacheapiinit.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    statecachename.MustParse("cache-1"),
			},
			Query: &statecacheapiinit.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
			Payload: &statecacheapiinit.ReqPayload{
				MaxRows:    100,
				MaxRowSize: 1024,
			},
		},
		Resp: &statecacheapiinit.Resp{
			Payload: &statecacheapiinit.RespPayload{
				Success: true,
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapiinit.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.Equal(t, api.Req.Payload.MaxRows, apiCopy.Req.Payload.MaxRows)
	require.Equal(t, api.Req.Payload.MaxRowSize, apiCopy.Req.Payload.MaxRowSize)
	require.Equal(t, api.Resp.Payload.Success, apiCopy.Resp.Payload.Success)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-init", spec.Id)
	require.Equal(t, "Initialize State Cache", spec.Desc().Name)
}
