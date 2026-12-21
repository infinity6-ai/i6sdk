package clearstorestart_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/clearstorestart"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez/platpipez"
	"github.com/stretchr/testify/require"
)

func TestUnitClearStoreStartApi(t *testing.T) {
	type testScenario struct {
		dataset string
		storeId string
		dryRun  bool
		force   bool
		runId   string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		api := &clearstorestart.Api{
			Req: &clearstorestart.Req{
				Params:  &clearstorestart.Params{Dataset: lakedsz.MustParse(s.dataset)},
				Payload: &clearstorestart.Payload{StoreId: s.storeId, DryRun: s.dryRun, Force: s.force},
			},
		}

		apiCopy := jsonz.MustCopy(api, &clearstorestart.Api{})
		require.Equal(t, api.Req, apiCopy.Req)

		spec := api.ApiSpec()
		require.Equal(t, "pipe-clear-store-start", spec.Id)
		require.Equal(t, "POST", spec.Method)
		require.Equal(t, "/api/pipe/dataset/{dataset}/start/plat_plat/clear-store-pipeline", spec.Path)
		desc := spec.Desc()
		require.Equal(t, "Start Clear Store Pipeline", desc.Name)
		require.Equal(t, "dataset", desc.Labels["token_types"])

		refs := api.ApiDataRefs()
		require.Contains(t, refs.PathParams.Object(true), "dataset")
		reqBody := refs.ReqBody.Object(true)
		require.Contains(t, reqBody, "store_id")
		require.Contains(t, reqBody, "dry_run")
		require.Contains(t, reqBody, "force")

		require.Equal(t, s.dataset, api.Dataset().String())
		pipe, ok := api.Pipe().(*platpipez.ClearStore)
		require.True(t, ok)
		require.Equal(t, s.storeId, pipe.StoreId)
		require.Equal(t, s.dryRun, pipe.DryRun)
		require.Equal(t, s.force, pipe.Force)
		require.Equal(t, s.dataset, pipe.Params()["dataset"])

		api.SetRespId(s.runId)
		require.Equal(t, s.runId, api.Resp.Payload.Id)
		require.Contains(t, api.ApiDataRefs().RespBody.Object(true), "id")
	}

	t.Run("dry run on a test store", func(t *testing.T) {
		check(t, testScenario{dataset: "my-dataset", storeId: "test-a", dryRun: true, runId: "run_1"})
	})
	t.Run("forced run on another store", func(t *testing.T) {
		check(t, testScenario{dataset: "my-dataset", storeId: "prod1", force: true, runId: "run_2"})
	})
}
