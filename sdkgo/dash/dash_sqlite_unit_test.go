package dash_test

import (
	"context"
	"fmt"
	"os"
	"testing"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisignedurl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitDashSignedUrlResolution(t *testing.T) {
	ctx := context.Background()
	tmpDir, err := os.MkdirTemp("", "i6-dash-signedurl-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	var signedUrlCalled bool
	apis := &sdkspecz.SdkApis{
		Invoker: func(_ context.Context, api apiz.Api) (int, error) {
			if sApi, ok := api.(*dszapisignedurl.Api); ok {
				signedUrlCalled = true
				require.Equal(t, lakedsz.MustParse("my-dataset"), sApi.Req.Params.Dataset)
				require.Equal(t, "i6tb://results.relevance-fashion-store-dash/store_id=42/sqlite.bin", sApi.Req.Payload.Paths[0].Path.String())

				sApi.Resp = &dszapisignedurl.Resp{
					Payload: &dszapisignedurl.RespPayload{
						Urls: []*dszapisignedurl.Url{
							{Url: "https://storage.example.com/signed-sqlite.bin?token=xyz"},
						},
					},
				}
				return 200, nil
			}
			return 404, fmt.Errorf("unexpected api: %s", api.ApiSpec().Id)
		},
	}

	client := dash.New(dash.Options{
		Apis: apis,
	})

	url, err := client.ResolveSqliteUrl(ctx, dash.QueryOptions{
		Dataset: "my-dataset",
		Table:   "results.relevance-fashion-store-dash",
		Partitions: map[string]string{
			"store_id": "42",
		},
	})
	require.NoError(t, err)
	require.True(t, signedUrlCalled)
	require.Equal(t, "https://storage.example.com/signed-sqlite.bin?token=xyz", url)

	t.Run("Missing table returns error", func(t *testing.T) {
		_, err := client.ResolveSqliteUrl(ctx, dash.QueryOptions{
			Dataset: "my-dataset",
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "table is required")
	})
}
