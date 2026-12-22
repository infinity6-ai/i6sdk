package statecacheapiget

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

// Row represents an entry in a cache line.
type Row struct {
	// Unique row ID.
	ID string `json:"id"`
	// Unix epoch in milliseconds when row expires (nil = never expires).
	Expires *int64 `json:"expires,omitempty"`
	// Unix epoch in milliseconds when row was updated.
	UpdatedAt int64 `json:"updated_at"`
	// Any JSON-serializable payload.
	Data any `json:"data"`
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Objective/custom cache name.
	Name statecachename.Name `json:"name"`
}

type ReqHeaders struct {
	// Client ETag for conditional retrieval.
	IfNoneMatch string `json:"if_none_match,omitempty"`
}

type ReqQuery struct {
	// Store ID.
	StoreId storeid.StoreId `json:"store_id"`
	// Client ETag for change validation.
	Etag string `json:"etag,omitempty"`
	// Client ETag (If-None-Match alias).
	IfNoneMatch string `json:"if_none_match,omitempty"`
}

type Req struct {
	Params  *ReqParams  `json:"params,omitempty"`
	Headers *ReqHeaders `json:"headers,omitempty"`
	Query   *ReqQuery   `json:"query,omitempty"`
}

func (r *Req) ClientEtag() string {
	if r == nil {
		return ""
	}
	if r.Headers != nil && r.Headers.IfNoneMatch != "" {
		return r.Headers.IfNoneMatch
	}
	if r.Query != nil && r.Query.Etag != "" {
		return r.Query.Etag
	}
	if r.Query != nil && r.Query.IfNoneMatch != "" {
		return r.Query.IfNoneMatch
	}
	return ""
}

type RespHeaders struct {
	// Response ETag hash representing current cache state.
	Etag string `json:"etag,omitempty"`
}

type RespPayload struct {
	// Response ETag hash representing current cache state.
	Etag string `json:"etag"`
	// True if cache has not changed relative to client ETag.
	NoChange bool `json:"no_change,omitempty"`
	// Active rows in the state cache.
	Rows []Row `json:"rows"`
}

type Resp struct {
	Headers *RespHeaders `json:"headers,omitempty"`
	Payload *RespPayload `json:"payload,omitempty"`
}

// Get State Cache
// Retrieves active rows from the state cache with ETag validation support.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: http.MethodGet,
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

type StatecacheGetId struct{}

func (StatecacheGetId) StatecacheGet(ctx context.Context, api *Api) (int, error) {
	panic("StatecacheGet not implemented: run 'go generate ./...'")
}
