package dash_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisignedurl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/internal/fszcache"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitDashExecuteSdkFunc(t *testing.T) {
	ctx := context.Background()
	tmpDir, err := os.MkdirTemp("", "i6-dash-exec-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	dbPath := createTestSqliteDb(t, tmpDir)
	dbBytes, err := os.ReadFile(dbPath)
	require.NoError(t, err)

	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", `"etag-db-exec"`)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(dbBytes)
	}))
	defer ts.Close()

	apis := &sdkspecz.SdkApis{
		Invoker: func(_ context.Context, api apiz.Api) (int, error) {
			if sApi, ok := api.(*dszapisignedurl.Api); ok {
				require.NotEmpty(t, sApi.Req.Payload.Paths)
				require.Contains(t, sApi.Req.Payload.Paths[0].Path.String(), "version=v1")
				require.Contains(t, sApi.Req.Payload.Paths[0].Path.String(), "store_id=1")
				sApi.Resp = &dszapisignedurl.Resp{
					Payload: &dszapisignedurl.RespPayload{
						Urls: []*dszapisignedurl.Url{
							{Url: ts.URL},
						},
					},
				}
				return 200, nil
			}
			return 404, nil
		},
	}

	fsStore, err := fszcache.NewFs(urlz.MustParse("file://" + filepath.Join(tmpDir, "cache")))
	require.NoError(t, err)
	downloader := fszcache.NewDownloader(fsStore)

	client := dash.New(dash.Options{
		Apis:       apis,
		Downloader: downloader,
	})

	fn := &relevancefashiondashfunnel.Func{
		Req: &relevancefashiondashfunnel.Req{
			Input: &relevancefashiondashfunnel.ReqInput{
				Dataset: lakedsz.MustParse("fashion-dataset"),
				Params: &relevancefashiondashfunnel.Params{
					MinYearMonth: "2026-07",
					MaxYearMonth: "2026-11",
				},
			},
			Partitions: &relevancefashiondashfunnel.ReqPartitions{
				StoreId: "1",
			},
		},
	}

	status, err := client.Execute(ctx, fn)
	require.NoError(t, err)
	require.Equal(t, 200, status)

	// Verify fn.Resp.Output was successfully populated from SQLite execution
	require.NotNil(t, fn.Resp)
	require.NotNil(t, fn.Resp.Output)
	require.Len(t, fn.Resp.Output.Results.Rows, 2)
	require.Equal(t, "view", fn.Resp.Output.Results.Rows[0].EventType)
	require.Equal(t, "true", fn.Resp.Output.Results.Rows[0].FromRec)
	require.Equal(t, "100", fn.Resp.Output.Results.Rows[0].QtEvents)
	require.Equal(t, "cart", fn.Resp.Output.Results.Rows[1].EventType)
	require.Equal(t, "25", fn.Resp.Output.Results.Rows[1].QtEvents)
}
