//go:generate go run -C ../../../mold . schemagen

// Package dummydataz provides dummy and testing table data structures for the Data Lake.
package dummydataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// Catalog represents a dummy catalog table entry used for testing and validation in the Data Lake.
type Catalog struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// Id is the unique identifier for the catalog item.
	Id string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// Product is the name or description of the product.
	Product string `json:"product" bigquery:"product"`
	// Price is the unit price of the product (must be non-negative).
	Price float64 `json:"price" bigquery:"price"`
	// QtInventory is the available inventory quantity (must be non-negative).
	QtInventory int64 `json:"qt_inventory" bigquery:"qt_inventory"`
	// StoreId is the identifier of the store owning this catalog item.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
}

// Validate checks that required fields are present and numeric constraints are satisfied.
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

// GetCreatedAt returns nil as dummy catalog records do not have a created_at timestamp.
func (c *Catalog) GetCreatedAt() *time.Time {
	return nil
}

// Table returns the lake table name ("dummy-catalog").
func (c *Catalog) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("dummy-catalog")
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
