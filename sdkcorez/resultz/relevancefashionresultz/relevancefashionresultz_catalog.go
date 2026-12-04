// Package relevancefashionresultz provides result models for the Relevance Fashion domain.
package relevancefashionresultz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/fsz/fszjson"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbpathz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
)

// CatalogSimpleReq represents query parameters for retrieving the simplified fashion catalog result.
type CatalogSimpleReq struct {
	// StoreId is the store identifier.
	StoreId storeid.StoreId `json:"store_id"`
}

// CatalogSimpleData represents a single SKU entry in the simplified fashion catalog result.
type CatalogSimpleData struct {
	// StoreId is the store identifier.
	StoreId storeid.StoreId `json:"store_id" bigquery:"store_id"`
	// SkuId is the SKU identifier.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
	// SkuDs is the SKU description.
	SkuDs string `json:"sku_ds" bigquery:"sku_ds"`
}

// CatalogSimple wraps the request parameters and response data for a simple catalog result.
type CatalogSimple struct {
	// Req holds the query parameters.
	Req CatalogSimpleReq `json:"req"`
	// Resp holds the slice of catalog SKU items.
	Resp []*CatalogSimpleData `json:"resp"`
}

// Download fetches and deserializes the catalog result slice from the provided URL.
func (c *CatalogSimple) Download(ctx context.Context, u *urlz.Url) bool {
	found, _, err := fszjson.DownloadSlice(ctx, &c.Resp, fszjson.DownloadOptions{
		Url:  u,
		Gzip: true,
	})
	errorz.Check(err)
	return found
}

// ResultName returns the canonical result identifier "relevance-fashion-catalog".
func (c *CatalogSimple) ResultName() string {
	return "relevance-fashion-catalog"
}

// QuerySchema returns the query parameters schema for the catalog result.
func (c *CatalogSimple) QuerySchema() *schemaz.Schema {
	return &schemaz.Schema{
		Object: func(read bool) map[string]*schemaz.Schema {
			return map[string]*schemaz.Schema{
				"store_id": {
					Desc:     &schemaz.Desc{Summary: "Store ID to query."},
					UrlValue: schemaz.ParseStrGet(&c.Req.StoreId, storeid.MustParse),
				},
			}
		},
	}
}

// Path returns the data lake storage path where the simple catalog result file is stored.
func (c *CatalogSimple) Path() laketbpathz.Path {
	return laketbpathz.MustParse(fmt.Sprintf("i6tb://results.relevance-fashion-catalog/store_id=%s/part.json.gz", c.Req.StoreId))
}

// Schema returns the data schema for the simple catalog response.
func (c *CatalogSimple) Schema() *schemaz.Schema {
	return &schemaz.Schema{
		Desc: &schemaz.Desc{Summary: "Store simple catalog loaded from the datalake file."},
		Array: schemaz.NewArray(schemaz.ArrayOptions[[]*CatalogSimpleData, *CatalogSimpleData]{
			Slice: func() *[]*CatalogSimpleData { return &c.Resp },
			NewElement: func(idx int) *CatalogSimpleData {
				return &CatalogSimpleData{}
			},
			Get: func(idx int, element **CatalogSimpleData) *schemaz.Schema {
				return &schemaz.Schema{
					Object: func(read bool) map[string]*schemaz.Schema {
						return map[string]*schemaz.Schema{
							"store_id": {
								Desc:  &schemaz.Desc{Summary: "Store identifier."},
								Field: func() any { return &(*element).StoreId },
							},
							"sku_id": {
								Desc:  &schemaz.Desc{Summary: "SKU identifier."},
								Field: func() any { return &(*element).SkuId },
							},
							"sku_ds": {
								Desc:  &schemaz.Desc{Summary: "SKU description."},
								Field: func() any { return &(*element).SkuDs },
							},
						}
					},
				}
			},
		}),
	}

}
