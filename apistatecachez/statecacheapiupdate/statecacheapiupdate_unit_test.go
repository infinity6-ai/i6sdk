package statecacheapiupdate_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiupdate"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheUpdateApi(t *testing.T) {
	api := &statecacheapiupdate.Api{
		Req: &statecacheapiupdate.Req{
			Params: &statecacheapiupdate.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    statecachename.MustParse("cache-1"),
			},
			Query: &statecacheapiupdate.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
			Payload: &statecacheapiupdate.ReqPayload{
				Puts: []statecacheapiupdate.Row{
					{ID: "row-1", Data: map[string]any{"key": "val"}},
				},
				Deletes: []string{"row-2"},
			},
		},
		Resp: &statecacheapiupdate.Resp{
			Headers: &statecacheapiupdate.RespHeaders{
				Etag: "etag-update-123",
			},
			Payload: &statecacheapiupdate.RespPayload{
				Etag: "etag-update-123",
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapiupdate.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.Len(t, apiCopy.Req.Payload.Puts, 1)
	require.Len(t, apiCopy.Req.Payload.Deletes, 1)
	require.Equal(t, "etag-update-123", apiCopy.Resp.Payload.Etag)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-update", spec.Id)
	require.Equal(t, "Update State Cache", spec.Desc().Name)
}
