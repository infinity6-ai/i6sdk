package infer_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitInferResolveSqliteUrl(t *testing.T) {
	ctx := context.Background()

	t.Run("Resolves sqlite.bin URL from model metadata", func(t *testing.T) {
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if mApi, ok := api.(*dszapimodelget.Api); ok {
					require.Equal(t, lakedsz.MustParse("my-ds"), mApi.Req.Params.Dataset)
					require.Equal(t, "relevance-fashion-fbt", mApi.Req.Params.ModelName)
					mApi.Resp = &dszapimodelget.Resp{
						Payload: &dszapimodelget.RespPayload{
							Urls: []*dszapimodelget.ModelFile{
								{Name: "config.json", Url: "https://example.com/config.json"},
								{Name: "sqlite.bin", Url: "https://example.com/sqlite.bin"},
							},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		client := infer.New(infer.Options{Apis: apis})
		url, err := client.ResolveSqliteUrl(ctx, infer.QueryOptions{
			Dataset:   "my-ds",
			ModelName: "relevance-fashion-fbt",
		})
		require.NoError(t, err)
		require.Equal(t, "https://example.com/sqlite.bin", url)
	})

	t.Run("Returns error when sqlite.bin file is missing", func(t *testing.T) {
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if mApi, ok := api.(*dszapimodelget.Api); ok {
					mApi.Resp = &dszapimodelget.Resp{
						Payload: &dszapimodelget.RespPayload{
							Urls: []*dszapimodelget.ModelFile{
								{Name: "config.json", Url: "https://example.com/config.json"},
							},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		client := infer.New(infer.Options{Apis: apis})
		_, err := client.ResolveSqliteUrl(ctx, infer.QueryOptions{
			Dataset:   "my-ds",
			ModelName: "relevance-fashion-fbt",
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "has no sqlite.bin file available")
	})
}
