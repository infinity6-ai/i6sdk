package statecacheapiput

import (
	"context"
	"fmt"
	"net/http"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

// CacheID constructs the cache line ID from dataset, store_id, and custom objective name.
func CacheID(dataset lakedsz.Dataset, storeID, name string) string {
	return fmt.Sprintf("%s-%s-%s", dataset.String(), storeID, name)
}

// Row represents an entry in a cache line.
type Row struct {
	// Unique row ID.
	ID string `json:"id"`
	// Unix epoch in seconds when row expires (nil = never expires).
	Expires *int64 `json:"expires,omitempty"`
	// Unix epoch in seconds when row was updated.
	UpdatedAt int64 `json:"updated_at"`
	// Any JSON-serializable payload.
	Data any `json:"data"`
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Store ID.
	StoreId string `json:"store_id"`
	// Objective/custom cache name.
	Name string `json:"name"`
}

type ReqPayload struct {
	// Optional max rows override.
	MaxRows int `json:"max_rows"`
	// Rows to insert or update.
	Rows []Row `json:"rows"`
}

type Req struct {
	Params  *ReqParams  `json:"params,omitempty"`
	Payload *ReqPayload `json:"payload,omitempty"`
}

type RespPayload struct {
	// Number of rows put into the cache.
	Count int `json:"count"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// Put State Cache
// Puts rows into the state cache.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: http.MethodPut,
		Path:   "/api/statecache/dataset/{dataset}/store/{store_id}/statecache/{name}",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type StatecachePutId struct{}

func (StatecachePutId) StatecachePut(ctx context.Context, api *Api) (int, error) {
	panic("StatecachePut not implemented: run 'go generate ./...'")
}
