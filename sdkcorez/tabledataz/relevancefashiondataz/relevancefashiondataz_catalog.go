//go:generate go run -C ../../../mold . schemagen
package relevancefashiondataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

type Catalog struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                                string   `json:"id" bigquery:"id"`
	Dataset                           *string  `json:"dataset" bigquery:"dataset"`
	StoreId                           string   `json:"store_id" bigquery:"store_id"`
	ProductId                         string   `json:"product_id" bigquery:"product_id"`
	SkuId                             string   `json:"sku_id" bigquery:"sku_id"`
	SkuDs                             string   `json:"sku_ds" bigquery:"sku_ds"`
	Inactive                          bool     `json:"inactive" bigquery:"inactive"`
	IngestedAt                        string   `json:"ingested_at" bigquery:"ingested_at"`
}

func (c *Catalog) Validate() error {
	if err := validation.StrNotEmpty(c.ID, "id is required"); err != nil {
		return fmt.Errorf("failed to validate id: %w", err)
	}
	if err := validation.StrNotEmpty(c.StoreId, "store_id is required"); err != nil {
		return fmt.Errorf("failed to validate store_id: %w", err)
	}
	if err := validation.StrNotEmpty(c.ProductId, "product_id is required"); err != nil {
		return fmt.Errorf("failed to validate product_id: %w", err)
	}
	if err := validation.StrNotEmpty(c.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	return nil
}

func (c *Catalog) GetCreatedAt() *time.Time {
	return nil
}

func (c *Catalog) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("relevance-fashion-catalog")
}

func (c *Catalog) SetDataset(ds lakedsz.Dataset) {
	val := ds.String()
	c.Dataset = &val
}

func (c *Catalog) SetIngestedAt(p string) {
	c.IngestedAt = p
}
