// Package targetingfinancedataz provides table data structures for the Targeting Finance domain.
package targetingfinancedataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// AdHoc represents numerical ad hocs vectors for clients in the Targeting Finance domain.
type AdHoc struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the ad hocs record.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store associated with these ad hocs.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
	// CreatedAt is the timestamp when the ad hoc vector was recorded.
	CreatedAt time.Time `json:"created_at" bigquery:"created_at"`
	// AdHocsFloat contains the list of named floating-point ad hocs.
	AdHocsFloat []*AdHocFloat `json:"ad_hocs_float" bigquery:"ad_hocs_float"`
}

// Validate checks that required fields are present, ad hocs are not empty, and ad hocs keys are unique.
func (c *AdHoc) Validate() error {
	_, err := storeid.Parse(c.StoreId)
	if err := tabledataz.FirstError(
		tabledataz.Required("id", c.ID),
		tabledataz.RequiredTime("created_at", c.CreatedAt),
		err,
	); err != nil {
		return err
	}
	if err := validation.NotEmpty(c.AdHocsFloat, "ad_hocs_float must not be empty"); err != nil {
		return fmt.Errorf("failed to validate ad_hocs_float: %w", err)
	}
	seen := make(map[string]struct{}, len(c.AdHocsFloat))
	for i, f := range c.AdHocsFloat {
		if f == nil {
			return fmt.Errorf("failed to validate ad_hocs_float at index %d: ad hoc cannot be nil", i)
		}
		if err := f.Validate(); err != nil {
			return fmt.Errorf("failed to validate ad_hocs_float at index %d: %w", i, err)
		}
		if _, dup := seen[f.Key]; dup {
			return fmt.Errorf("failed to validate ad_hocs_float at index %d: duplicated key %q", i, f.Key)
		}
		seen[f.Key] = struct{}{}
	}
	return nil
}

// GetCreatedAt returns the ad hocs vector creation timestamp.
func (c *AdHoc) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

// Table returns the lake table name ("targeting-finance-client-ad-hoc").
func (c *AdHoc) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-ad-hoc")
}

// SetDataset sets the dataset field for the ad hocs record.
func (c *AdHoc) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = new(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the ad hocs record.
func (c *AdHoc) SetIngestedAt(p string) {
	c.IngestedAt = p
}

// AdHocFloat represents a single named floating-point ad hoc key-value pair.
type AdHocFloat struct {
	// Key is the unique ad hoc name or identifier.
	Key string `json:"key" bigquery:"key"`
	// Value is the numerical value of the ad hoc.
	Value float64 `json:"value" bigquery:"value"`
}

// Validate checks that the ad hoc Key is not empty.
func (f *AdHocFloat) Validate() error {
	return tabledataz.Required("key", f.Key)
}
