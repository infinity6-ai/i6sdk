package statecacheapideletecache

import (
	"context"
	"fmt"
	"net/http"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

// CacheID constructs the cache line ID from dataset, store_id, and custom objective name.
func CacheID(dataset lakedsz.Dataset, storeID storeid.StoreId, name statecachename.Name) string {
	return fmt.Sprintf("%s-%s-%s", dataset.String(), storeID.String(), name.String())
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Objective/custom cache name.
	Name statecachename.Name `json:"name"`
}

type ReqQuery struct {
	// Store ID.
	StoreId storeid.StoreId `json:"store_id"`
}

type Req struct {
	Params *ReqParams `json:"params,omitempty"`
	Query  *ReqQuery  `json:"query,omitempty"`
}

type RespPayload struct {
	// Whether the deletion succeeded.
	Success bool `json:"success"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// Delete State Cache
// Deletes an entire state cache entity.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: http.MethodDelete,
		Path:   "/api/statecache/dataset/{dataset}/statecache/{name}",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type StatecacheDeleteCacheId struct{}

func (StatecacheDeleteCacheId) StatecacheDeleteCache(ctx context.Context, api *Api) (int, error) {
	panic("StatecacheDeleteCache not implemented: run 'go generate ./...'")
}
