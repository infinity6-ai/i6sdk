package infer_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapistreamevent"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitInferExecuteSdkFunc(t *testing.T) {
	ctx := context.Background()
	tmpDir, err := os.MkdirTemp("", "i6-infer-func-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	dbPath := createTestModelSqliteDb(t, tmpDir)
	dbBytes, err := os.ReadFile(dbPath)
	require.NoError(t, err)

	tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", `"etag-db-func"`)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(dbBytes)
	}))
	defer tsStorage.Close()

	apis := &sdkspecz.SdkApis{
		Invoker: func(_ context.Context, api apiz.Api) (int, error) {
			switch typed := api.(type) {
			case *dszapimodelget.Api:
				typed.Resp = &dszapimodelget.Resp{
					Payload: &dszapimodelget.RespPayload{
						Urls: []*dszapimodelget.ModelFile{
							{Name: "sqlite.bin", Url: tsStorage.URL},
						},
					},
				}
				return 200, nil
			case *tfzapimodelpredict.Api:
				typed.Resp = &tfzapimodelpredict.Resp{
					Payload: &tfzapimodelpredict.RespPayload{
						Outputs: `{"predictions": [0.95, 0.90, 0.85]}`,
					},
				}
				return 200, nil
			case *ingestzapistreamevent.Api:
				return 200, nil
			default:
				return 404, nil
			}
		},
	}

	fsStore, err := fszcache.NewFs(urlz.MustParse("file://" + filepath.Join(tmpDir, "cache")))
	require.NoError(t, err)
	downloader := fszcache.NewDownloader(fsStore)

	client := infer.New(infer.Options{
		Apis:       apis,
		Downloader: downloader,
	})

	fn := &inferzrelevancefashionfbt.Func{
		Req: &inferzrelevancefashionfbt.Req{
			Input: &inferzrelevancefashionfbt.ReqInput{
				Dataset:   lakedsz.MustParse("fashion-dataset"),
				SessionId: "sess-999",
				UserId:    "user-888",
				Skus: []*inferzrelevancefashionfbt.Sku{
					{SkuId: "sku-in-cart"}, // in cart
				},
			},
			Partitions: &inferzrelevancefashionfbt.ReqPartitions{
				StoreId: "1",
			},
		},
	}

	status, err := client.Execute(ctx, fn)
	require.NoError(t, err)
	require.Equal(t, 200, status)

	require.NotNil(t, fn.Resp)
	require.NotNil(t, fn.Resp.Output)
	// Pure infer returns all 3 results as-is without domain-specific cart filtering
	require.Len(t, fn.Resp.Output.Results, 3)
	require.Equal(t, 0.95, fn.Resp.Output.Results[0].Rating)
	require.Len(t, fn.Resp.Output.Results[0].Skus, 1)
	require.Equal(t, "sku-rec-1", fn.Resp.Output.Results[0].Skus[0].SkuId)
	require.Equal(t, "sku-in-cart", fn.Resp.Output.Results[1].Skus[0].SkuId)
	require.Equal(t, "sku-rec-2", fn.Resp.Output.Results[2].Skus[0].SkuId)
}
