package statecacheapiput_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiput"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecachePutApi(t *testing.T) {
	api := &statecacheapiput.Api{
		Req: &statecacheapiput.Req{
			Params: &statecacheapiput.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				StoreId: "store-1",
				Name:    "cache-1",
			},
			Payload: &statecacheapiput.ReqPayload{
				MaxRows: 50,
				Rows: []statecacheapiput.Row{
					{ID: "row-1", Data: map[string]any{"key": "val"}},
				},
			},
		},
		Resp: &statecacheapiput.Resp{
			Payload: &statecacheapiput.RespPayload{
				Count: 1,
			},
		},
	}

	apiCopy := jsonz.MustCopy(api, &statecacheapiput.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Len(t, apiCopy.Req.Payload.Rows, 1)
	require.Equal(t, 1, apiCopy.Resp.Payload.Count)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-put", spec.Id)
	require.Equal(t, "Put State Cache", spec.Desc().Name)
}
