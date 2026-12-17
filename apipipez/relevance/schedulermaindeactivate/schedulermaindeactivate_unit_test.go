package schedulermaindeactivate_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/schedulermaindeactivate"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/pipe/relevancefashionpipez"
	"github.com/stretchr/testify/require"
)

func TestUnitSchedulerDeactivateMainApi(t *testing.T) {
	api := &schedulermaindeactivate.Api{
		Req: &schedulermaindeactivate.Req{
			Params: &schedulermaindeactivate.ReqParams{
				Dataset: lakedsz.MustParse("my-dataset"),
			},
			Payload: &relevancefashionpipez.Main{},
		},
	}

	apiCopy := jsonz.MustCopy(api, &schedulermaindeactivate.Api{})
	require.Equal(t, api.Req.Params.Dataset.Get(), apiCopy.Req.Params.Dataset.Get())

	spec := api.ApiSpec()
	require.Equal(t, "relevance-fashion-scheduler-main-deactivate", spec.Id)
	require.Equal(t, "/api/pipe/dataset/{dataset}/scheduler/deactivate/relevance-fashion/relevance-fashion-main", spec.Path)
}
