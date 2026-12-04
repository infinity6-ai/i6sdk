//go:generate go run -C ../../../mold . schemagen
package dummydataz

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
	Id                                string   `json:"id" bigquery:"id"`
	Dataset                           *string  `json:"dataset" bigquery:"dataset"`
	Product                           string   `json:"product" bigquery:"product"`
	Price                             float64  `json:"price" bigquery:"price"`
	QtInventory                       int64    `json:"qt_inventory" bigquery:"qt_inventory"`
	StoreId                           string   `json:"store_id" bigquery:"store_id"`
	IngestedAt                        string   `json:"ingested_at" bigquery:"ingested_at"`
}

func (c *Catalog) Validate() error {
	if err := validation.StrNotEmpty(c.Id, "id is required"); err != nil {
		return fmt.Errorf("failed to validate id: %w", err)
	}
	if err := validation.StrNotEmpty(c.Product, "product is required"); err != nil {
		return fmt.Errorf("failed to validate product: %w", err)
	}
	if err := validation.StrNotEmpty(c.StoreId, "store_id is required"); err != nil {
		return fmt.Errorf("failed to validate store_id: %w", err)
	}
	if err := validation.GreaterOrEqual(c.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	if err := validation.GreaterOrEqual(c.QtInventory, int64(0), "qt_inventory must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate qt_inventory: %w", err)
	}
	return nil
}

func (c *Catalog) GetCreatedAt() *time.Time {
	return nil
}

func (c *Catalog) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("dummy-catalog")
}

func (c *Catalog) SetDataset(ds lakedsz.Dataset) {
	val := ds.String()
	c.Dataset = &val
}

func (c *Catalog) SetIngestedAt(p string) {
	c.IngestedAt = p
}
