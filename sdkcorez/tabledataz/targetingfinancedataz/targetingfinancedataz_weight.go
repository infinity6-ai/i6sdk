//go:generate go run -C ../../../mold . schemagen

// Package targetingfinancedataz provides table data structures for the Targeting Finance domain.
package targetingfinancedataz

import (
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// Weight represents an entity sample weight in the Targeting Finance domain, used for model training and scoring.
type Weight struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the weight record.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store associated with this weight record.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
	// Weight is the floating-point sample weight value assigned to the entity.
	Weight float64 `json:"weight" bigquery:"weight"`
}

// Validate checks that ID and StoreId are present and valid.
func (w *Weight) Validate() error {
	_, err := storeid.Parse(w.StoreId)
	return tabledataz.FirstError(tabledataz.Required("id", w.ID), err)
}

// GetCreatedAt returns nil as weight records do not have a created_at timestamp.
func (w *Weight) GetCreatedAt() *time.Time {
	return nil
}

// Table returns the lake table name ("targeting-finance-weights").
func (w *Weight) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-weights")
}

// SetDataset sets the dataset field for the weight record.
func (w *Weight) SetDataset(ds lakedsz.Dataset) {
	w.Dataset = tabledataz.NewBqNullString(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the weight record.
func (w *Weight) SetIngestedAt(p string) {
	w.IngestedAt = p
}
