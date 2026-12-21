package statecacheapiput_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiput"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecachePutApi(t *testing.T) {
	api := &statecacheapiput.Api{
		Req: &statecacheapiput.Req{
			Params: &statecacheapiput.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    "cache-1",
			},
			Query: &statecacheapiput.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
			Payload: &statecacheapiput.ReqPayload{
				Rows: []statecacheapiput.Row{
					{ID: "row-1", Data: map[string]any{"key": "val"}},
				},
			},
		},
		Resp: &statecacheapiput.Resp{
			Headers: &statecacheapiput.RespHeaders{
				Etag: "etag-put-123",
			},
			Payload: &statecacheapiput.RespPayload{
				Etag: "etag-put-123",
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapiput.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)
	require.Len(t, apiCopy.Req.Payload.Rows, 1)
	require.Equal(t, "etag-put-123", apiCopy.Resp.Payload.Etag)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-put", spec.Id)
	require.Equal(t, "Put State Cache", spec.Desc().Name)
}
