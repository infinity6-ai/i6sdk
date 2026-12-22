package statecacheapigetsqlite_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapigetsqlite"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/stretchr/testify/require"
)

func TestUnitStatecacheGetSqliteApi(t *testing.T) {
	api := &statecacheapigetsqlite.Api{
		Req: &statecacheapigetsqlite.Req{
			Params: &statecacheapigetsqlite.ReqParams{
				Dataset: lakedsz.MustParse("myds"),
				Name:    statecachename.MustParse("cache-1"),
			},
			Query: &statecacheapigetsqlite.ReqQuery{
				StoreId: storeid.MustParse("store-1"),
			},
			Headers: &statecacheapigetsqlite.ReqHeaders{
				IfNoneMatch: "etag-abc",
			},
		},
		Resp: &statecacheapigetsqlite.Resp{
			Headers: &statecacheapigetsqlite.RespHeaders{
				Etag: "etag-def",
			},
		},
	}

	require.Equal(t, "etag-abc", api.Req.ClientEtag())

	apiCopy := jsonz.MustCopy(api, &statecacheapigetsqlite.Api{})
	require.Equal(t, api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)
	require.Equal(t, api.Req.Query.StoreId, apiCopy.Req.Query.StoreId)

	spec := api.ApiSpec()
	require.Equal(t, "statecache-get-sqlite", spec.Id)
	require.Equal(t, "Get State Cache as SQLite", spec.Desc().Name)
}
