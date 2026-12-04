//go:generate go run -C ../../../mold . schemagen
package prcbiddingmaindataz

import (
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

type Catalog struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                                string               `json:"id" bigquery:"id"`
	StoreId                           string               `json:"store_id" bigquery:"store_id"`
	Dataset                           *string              `json:"dataset" bigquery:"dataset"`
	Desc                              string               `json:"desc" bigquery:"desc"`
	Supplier                          string               `json:"supplier" bigquery:"supplier"`
	Status                            string               `json:"status" bigquery:"status"`
	ExclusiveSale                     string               `json:"exclusive_sale" bigquery:"exclusive_sale"`
	Hierarchy                         []GenericStringField `json:"hierarchy" bigquery:"hierarchy"`
	IngestedAt                        string               `json:"ingested_at" bigquery:"ingested_at"`
}

type GenericStringField struct {
	Name  string `json:"name" bigquery:"name"`
	Value string `json:"value" bigquery:"value"`
}

func (c *Catalog) Validate() error {
	return tabledataz.FirstError(
		tabledataz.Str("id", c.ID, 64),
		tabledataz.Required("desc", c.Desc),
		tabledataz.Required("supplier", c.Supplier),
		tabledataz.Required("status", c.Status),
		tabledataz.Required("exclusive_sale", c.ExclusiveSale),
	)
}

func (c *Catalog) GetCreatedAt() *time.Time {
	return nil
}

func (c *Catalog) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("prcbidding-main-catalog")
}

func (c *Catalog) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

func (c *Catalog) SetIngestedAt(p string) {
	c.IngestedAt = p
}
