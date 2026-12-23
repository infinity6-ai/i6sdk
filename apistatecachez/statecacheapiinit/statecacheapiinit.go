package statecacheapiinit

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

type ReqPayload struct {
	// Maximum rows capacity.
	MaxRows int `json:"max_rows"`
	// Maximum row size in bytes (calculated from JSON of the row object).
	MaxRowSize int `json:"max_row_size,omitempty"`
}

type Req struct {
	Params  *ReqParams  `json:"params,omitempty"`
	Query   *ReqQuery   `json:"query,omitempty"`
	Payload *ReqPayload `json:"payload,omitempty"`
}

type RespPayload struct {
	// Whether the initialization succeeded.
	Success bool `json:"success"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// Initialize State Cache
// Initializes a state cache line with max rows capacity and empty data.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: http.MethodPost,
		Path:   "/api/statecache/dataset/{dataset}/statecache/{name}/init",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type StatecacheInitId struct{}

func (StatecacheInitId) StatecacheInit(ctx context.Context, api *Api) (int, error) {
	panic("StatecacheInit not implemented: run 'go generate ./...'")
}
