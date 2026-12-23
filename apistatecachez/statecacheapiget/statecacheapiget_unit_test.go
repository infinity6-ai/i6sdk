package statecacheapiget_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiget"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheGetApi(t *testing.T) {
	api := &statecacheapiget.Api{
		Req: &statecacheapiget.Req{
			Params: &statecacheapiget.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    statecachename.MustParse("cache-1"),
			},
			Query: &statecacheapiget.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
			Headers: &statecacheapiget.ReqHeaders{
				IfNoneMatch: "etag-123",
			},
		},
		Resp: &statecacheapiget.Resp{
			Headers: &statecacheapiget.RespHeaders{
				Etag: "etag-456",
			},
			Payload: &statecacheapiget.RespPayload{
				Etag: "etag-456",
				Rows: []statecacheapiget.Row{
					{ID: "row-1", Data: new("val")},
				},
			},
		},
	}

	require.Equal(t, "etag-123", api.Req.ClientEtag())

	apiCopy := jsonz.MustCopy(api, &statecacheapiget.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.Equal(t, api.Resp.Payload.Etag, apiCopy.Resp.Payload.Etag)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-get", spec.Id)
	require.Equal(t, "Get State Cache", spec.Desc().Name)
}
