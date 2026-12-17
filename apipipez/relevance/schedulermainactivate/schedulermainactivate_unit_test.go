package schedulermainactivate_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/schedulermainactivate"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/pipe/relevancefashionpipez"
	"github.com/stretchr/testify/require"
)

func TestUnitSchedulerActivateMainApi(t *testing.T) {
	api := &schedulermainactivate.Api{
		Req: &schedulermainactivate.Req{
			Params: &schedulermainactivate.ReqParams{
				Dataset: lakedsz.MustParse("my-dataset"),
			},
			Payload: &relevancefashionpipez.Main{},
		},
	}

	apiCopy := jsonz.MustCopy(api, &schedulermainactivate.Api{})
	require.Equal(t, api.Req.Params.Dataset.Get(), apiCopy.Req.Params.Dataset.Get())

	spec := api.ApiSpec()
	require.Equal(t, "relevance-fashion-scheduler-main-activate", spec.Id)
	require.Equal(t, "/api/pipe/dataset/{dataset}/scheduler/activate/relevance-fashion/relevance-fashion-main", spec.Path)
}
