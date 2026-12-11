package ingest_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/ingestztoken"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitIngestGetUrl(t *testing.T) {
	ctx := context.Background()

	t.Run("Requests signed URLs from ingest service", func(t *testing.T) {
		var called bool
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if gApi, ok := api.(*ingestzapigeturl.Api); ok {
					called = true
					require.Equal(t, lakedsz.MustParse("my-dataset"), gApi.Req.Params.Dataset)
					require.Equal(t, laketbnamez.MustParse("events"), gApi.Req.Payload.Table)
					require.Equal(t, 2, gApi.Req.Payload.Amount)
					require.Equal(t, "2026-11", gApi.Req.Payload.Partitions["month"])

					gApi.Resp = &ingestzapigeturl.Resp{
						Payload: &ingestzapigeturl.RespPayload{
							IngestId: ingestztoken.MustParse("ingest-token-123"),
							Uploads: []string{
								"https://storage.example.com/put-1",
								"https://storage.example.com/put-2",
							},
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		client := ingest.New(ctx, ingest.Options{Apis: apis})
		res, err := client.GetUrl(ctx, "my-dataset", "events", map[string]string{"month": "2026-11"}, 2)
		require.NoError(t, err)
		require.True(t, called)
		require.Equal(t, "ingest-token-123", res.IngestId)
		require.Equal(t, "https://storage.example.com/put-1", res.Url)
		require.Len(t, res.Urls, 2)
	})

	t.Run("Validation errors on missing fields", func(t *testing.T) {
		client := ingest.New(ctx, ingest.Options{})
		_, err := client.GetUrl(ctx, "", "events", nil, 1)
		require.Error(t, err)
		require.Contains(t, err.Error(), "dataset is required")

		_, err = client.GetUrl(ctx, "my-dataset", "", nil, 1)
		require.Error(t, err)
		require.Contains(t, err.Error(), "table is required")
	})
}
