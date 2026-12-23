package statecacheapilist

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

// CachePrefix constructs the ID prefix for all caches under a dataset and store_id.
func CachePrefix(dataset lakedsz.Dataset, storeID storeid.StoreId) string {
	return fmt.Sprintf("%s-%s-", dataset.String(), storeID.String())
}

// StateCacheInfo contains metadata for a state cache without its data payload.
type StateCacheInfo struct {
	// The stateCacheId.
	ID string `json:"id"`
	// The persisted max capacity.
	MaxRows int `json:"max_rows"`
	// The persisted max row size in bytes.
	MaxRowSize int `json:"max_row_size,omitempty"`
	// Unix epoch in milliseconds when the state cache was last updated.
	UpdatedAt int64 `json:"updated_at,omitempty"`
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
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
	// Metadata list of matching state caches.
	Caches []StateCacheInfo `json:"caches"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// List State Caches
// Lists metadata for state caches matching the dataset and store ID.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: http.MethodGet,
		Path:   "/api/statecache/dataset/{dataset}/statecache",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type StatecacheListId struct{}

func (StatecacheListId) StatecacheList(ctx context.Context, api *Api) (int, error) {
	panic("StatecacheList not implemented: run 'go generate ./...'")
}
