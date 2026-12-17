package schedulerlist_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/schedulerlist"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/stretchr/testify/require"
)

func TestUnitSchedulerListApi(t *testing.T) {
	type testScenario struct {
		api          *schedulerlist.Api
		wantId       string
		wantPath     string
		wantName     string
		wantSchedLen int
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		apiCopy := jsonz.MustCopy(s.api, &schedulerlist.Api{})
		require.Equal(t, s.api.Req.Params.Dataset, apiCopy.Req.Params.Dataset)

		if s.api.Resp != nil && s.api.Resp.Payload != nil {
			require.NotNil(t, apiCopy.Resp)
			require.NotNil(t, apiCopy.Resp.Payload)
			require.Len(t, apiCopy.Resp.Payload.Schedulers, s.wantSchedLen)
			if s.wantSchedLen > 0 {
				require.Equal(t, s.api.Resp.Payload.Schedulers[0].Dataset, apiCopy.Resp.Payload.Schedulers[0].Dataset)
				require.Equal(t, s.api.Resp.Payload.Schedulers[0].SolutionDomain, apiCopy.Resp.Payload.Schedulers[0].SolutionDomain)
				require.Equal(t, s.api.Resp.Payload.Schedulers[0].Pipename, apiCopy.Resp.Payload.Schedulers[0].Pipename)
				require.Equal(t, s.api.Resp.Payload.Schedulers[0].Params, apiCopy.Resp.Payload.Schedulers[0].Params)
				require.Equal(t, s.api.Resp.Payload.Schedulers[0].Active, apiCopy.Resp.Payload.Schedulers[0].Active)
			}
		}

		spec := s.api.ApiSpec()
		require.Equal(t, s.wantId, spec.Id)
		require.Equal(t, s.wantPath, spec.Path)
		require.Equal(t, s.wantName, spec.Desc().Name)
	}

	t.Run("Valid request with configured schedulers", func(t *testing.T) {
		check(t, testScenario{
			api: &schedulerlist.Api{
				Req: &schedulerlist.Req{
					Params: &schedulerlist.ReqParams{
						Dataset: lakedsz.MustParse("myds"),
					},
				},
				Resp: &schedulerlist.Resp{
					Payload: &schedulerlist.RespPayload{
						Schedulers: []schedulerlist.Scheduler{
							{
								Dataset:        "myds",
								SolutionDomain: solutiondomain.RelevanceFashion,
								Pipename:       "relevance-fashion-batch-ingest",
								Params:         map[string]string{"batch_id": "b1"},
								Active:         true,
							},
							{
								Dataset:        "myds",
								SolutionDomain: solutiondomain.RelevanceFashion,
								Pipename:       "relevance-fashion-main",
								Params:         map[string]string{"dataset": "myds"},
								Active:         false,
							},
						},
					},
				},
			},
			wantId:       "pipe-scheduler-list",
			wantPath:     "/api/pipe/dataset/{dataset}/scheduler/list",
			wantName:     "List Pipeline Schedulers",
			wantSchedLen: 2,
		})
	})

	t.Run("Valid request with empty schedulers", func(t *testing.T) {
		check(t, testScenario{
			api: &schedulerlist.Api{
				Req: &schedulerlist.Req{
					Params: &schedulerlist.ReqParams{
						Dataset: lakedsz.MustParse("emptyds"),
					},
				},
				Resp: &schedulerlist.Resp{
					Payload: &schedulerlist.RespPayload{
						Schedulers: []schedulerlist.Scheduler{},
					},
				},
			},
			wantId:       "pipe-scheduler-list",
			wantPath:     "/api/pipe/dataset/{dataset}/scheduler/list",
			wantName:     "List Pipeline Schedulers",
			wantSchedLen: 0,
		})
	})
}
