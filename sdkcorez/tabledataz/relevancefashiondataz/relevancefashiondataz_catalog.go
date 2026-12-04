//go:generate go run -C ../../../mold . schemagen

// Package relevancefashiondataz provides table data structures for the Relevance Fashion domain.
package relevancefashiondataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// Catalog represents a product SKU entry in the Relevance Fashion catalog table.
type Catalog struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the catalog record.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store owning this catalog item.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// ProductId is the identifier of the parent product.
	ProductId string `json:"product_id" bigquery:"product_id"`
	// SkuId is the unique identifier for the specific SKU.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
	// SkuDs is the description or display name of the SKU.
	SkuDs string `json:"sku_ds" bigquery:"sku_ds"`
	// Inactive indicates whether the SKU is currently inactive or discontinued.
	Inactive bool `json:"inactive" bigquery:"inactive"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
}

// Validate checks that required fields (ID, StoreId, ProductId, SkuId) are present.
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

// GetCreatedAt returns nil as catalog records do not have a created_at timestamp.
func (c *Catalog) GetCreatedAt() *time.Time {
	return nil
}

// Table returns the lake table name ("relevance-fashion-catalog").
func (c *Catalog) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("relevance-fashion-catalog")
}

// SetDataset sets the dataset field for the catalog record.
func (c *Catalog) SetDataset(ds lakedsz.Dataset) {
	val := ds.String()
	c.Dataset = &val
}

// SetIngestedAt sets the ingestion timestamp string for the catalog record.
func (c *Catalog) SetIngestedAt(p string) {
	c.IngestedAt = p
}
