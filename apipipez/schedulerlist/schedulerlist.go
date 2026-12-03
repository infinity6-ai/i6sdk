//go:generate go run -C ../../mold . schemagen
package schedulerlist

import (
	"context"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

type Scheduler struct {
	// Dataset identifier.
	Dataset string `json:"dataset"`
	// Solution domain of the pipeline.
	SolutionDomain solutiondomain.SolutionDomain `json:"solution_domain"`
	// Pipeline name.
	Pipename string `json:"pipename"`
	// Parameters configured for the scheduler.
	Params map[string]string `json:"params"`
	// Whether the scheduler is active.
	Active bool `json:"active"`
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
}

type Req struct {
	Params *ReqParams `json:"params,omitempty"`
}

// Response containing the configured schedulers.
type RespPayload struct {
	// Schedulers configured for the dataset.
	Schedulers []Scheduler `json:"schedulers"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// List Pipeline Schedulers
// Lists all pipeline schedulers configured for a dataset.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: "GET",
		Path:   "/api/pipe/dataset/{dataset}/scheduler/list",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type PipezSchedulerListId struct{}

func (PipezSchedulerListId) PipezSchedulerList(ctx context.Context, api *Api) (int, error) {
	panic("PipezSchedulerList not implemented: run 'go generate ./...'")
}
