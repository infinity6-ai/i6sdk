package statecacheapidelete

import (
	"context"
	"fmt"
	"net/http"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

// CacheID constructs the cache line ID from dataset, store_id, and custom objective name.
func CacheID(dataset lakedsz.Dataset, storeID storeid.StoreId, name string) string {
	return fmt.Sprintf("%s-%s-%s", dataset.String(), storeID.String(), name)
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Objective/custom cache name.
	Name string `json:"name"`
}

type ReqQuery struct {
	// Store ID.
	StoreId storeid.StoreId `json:"store_id"`
}

type ReqPayload struct {
	// Row IDs to delete from the state cache.
	Ids []string `json:"ids"`
}

type Req struct {
	Params  *ReqParams  `json:"params,omitempty"`
	Query   *ReqQuery   `json:"query,omitempty"`
	Payload *ReqPayload `json:"payload,omitempty"`
}

type RespPayload struct {
	// Whether the deletion succeeded.
	Success bool `json:"success"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// Delete Rows from State Cache
// Deletes specific rows by IDs from the state cache.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: http.MethodPost,
		Path:   "/api/statecache/dataset/{dataset}/statecache/{name}/delete",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type StatecacheDeleteId struct{}

func (StatecacheDeleteId) StatecacheDelete(ctx context.Context, api *Api) (int, error) {
	panic("StatecacheDelete not implemented: run 'go generate ./...'")
}
