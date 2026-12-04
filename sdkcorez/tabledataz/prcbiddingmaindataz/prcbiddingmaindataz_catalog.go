//go:generate go run -C ../../../mold . schemagen

// Package prcbiddingmaindataz provides table data structures for the Price Bidding Main domain.
package prcbiddingmaindataz

import (
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// Catalog represents a catalog entry in the Price Bidding Main domain.
type Catalog struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the catalog item (max 64 characters).
	ID string `json:"id" bigquery:"id"`
	// StoreId is the identifier of the store owning this catalog item.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// Desc is the product or catalog item description.
	Desc string `json:"desc" bigquery:"desc"`
	// Supplier is the name or identifier of the supplier.
	Supplier string `json:"supplier" bigquery:"supplier"`
	// Status is the operational or availability status of the catalog item.
	Status string `json:"status" bigquery:"status"`
	// ExclusiveSale indicates exclusive sales channel or arrangement details.
	ExclusiveSale string `json:"exclusive_sale" bigquery:"exclusive_sale"`
	// Hierarchy contains category or classification hierarchy levels.
	Hierarchy []GenericStringField `json:"hierarchy" bigquery:"hierarchy"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
}

// GenericStringField represents a named string attribute, such as a category hierarchy level.
type GenericStringField struct {
	// Name is the attribute or hierarchy level name.
	Name string `json:"name" bigquery:"name"`
	// Value is the attribute value.
	Value string `json:"value" bigquery:"value"`
}

// Validate checks that required fields are present and constraints are met.
func (c *Catalog) Validate() error {
	return tabledataz.FirstError(
		tabledataz.Str("id", c.ID, 64),
		tabledataz.Required("desc", c.Desc),
		tabledataz.Required("supplier", c.Supplier),
		tabledataz.Required("status", c.Status),
		tabledataz.Required("exclusive_sale", c.ExclusiveSale),
	)
}

// GetCreatedAt returns nil as catalog records do not have a created_at timestamp.
func (c *Catalog) GetCreatedAt() *time.Time {
	return nil
}

// Table returns the lake table name ("prcbidding-main-catalog").
func (c *Catalog) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("prcbidding-main-catalog")
}

// SetDataset sets the dataset field for the catalog record.
func (c *Catalog) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = new(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the catalog record.
func (c *Catalog) SetIngestedAt(p string) {
	c.IngestedAt = p
}
