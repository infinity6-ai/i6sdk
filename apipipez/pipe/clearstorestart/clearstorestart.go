package clearstorestart

import (
	"context"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez/platpipez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

// Params contains path parameters embedded in the route URL.
type Params struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
}

// Payload contains the store to clear and the run options.
type Payload struct {
	// Store whose data is deleted.
	StoreId string `json:"store_id"`
	// Only log the partitions that would be deleted.
	DryRun bool `json:"dry_run"`
	// Required when the store id does not start with test.
	Force bool `json:"force"`
}

// RespPayload contains the execution result of starting the pipeline.
type RespPayload struct {
	// Pipeline run identifier.
	Id string `json:"id"`
}

// Req encapsulates all incoming HTTP data for the endpoint.
type Req struct {
	Params  *Params  `json:"params,omitempty"`
	Payload *Payload `json:"payload,omitempty"`
}

// Resp encapsulates all outgoing HTTP data for the endpoint.
type Resp struct {
	Payload *RespPayload `json:"payload"`
}

// Start Clear Store Pipeline
// Platform pipe for any solution: deletes all lake data of one store (keeping its registration) and returns the pipeline run id.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req"`
	Resp                  *Resp `json:"resp"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: "POST",
		Path:   "/api/pipe/dataset/{dataset}/start/plat_plat/clear-store-pipeline",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type PipeClearStoreStartId struct{}

func (PipeClearStoreStartId) PipeClearStoreStart(ctx context.Context, api *Api) (int, error) {
	panic("PipeClearStoreStart not implemented: run 'go generate ./...'")
}

func (d *Api) Dataset() lakedsz.Dataset {
	if d.Req == nil || d.Req.Params == nil {
		return lakedsz.Dataset{}
	}
	return d.Req.Params.Dataset
}

func (d *Api) Pipe() pipez.Pipe {
	p := &platpipez.ClearStore{}
	if d.Req != nil && d.Req.Params != nil {
		p.Dataset = d.Req.Params.Dataset.String()
	}
	if d.Req != nil && d.Req.Payload != nil {
		p.StoreId = d.Req.Payload.StoreId
		p.DryRun = d.Req.Payload.DryRun
		p.Force = d.Req.Payload.Force
	}
	return p
}

func (d *Api) SetRespId(id string) {
	if d.Resp == nil {
		d.Resp = &Resp{}
	}
	if d.Resp.Payload == nil {
		d.Resp.Payload = &RespPayload{}
	}
	d.Resp.Payload.Id = id
}
