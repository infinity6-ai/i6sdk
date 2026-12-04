//go:generate go run -C ../../../mold . schemagen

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

// ClientFeatures represents numerical feature vectors for clients in the Targeting Finance domain.
type ClientFeatures struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the features record.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store associated with these features.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
	// CreatedAt is the timestamp when the feature vector was recorded.
	CreatedAt time.Time `json:"created_at" bigquery:"created_at"`
	// FeaturesFloat contains the list of named floating-point features.
	FeaturesFloat []*FeatureFloat `json:"features_float" bigquery:"features_float"`
}

// Validate checks that required fields are present, features are not empty, and feature keys are unique.
func (c *ClientFeatures) Validate() error {
	_, err := storeid.Parse(c.StoreId)
	if err := tabledataz.FirstError(
		tabledataz.Required("id", c.ID),
		tabledataz.RequiredTime("created_at", c.CreatedAt),
		err,
	); err != nil {
		return err
	}
	if err := validation.NotEmpty(c.FeaturesFloat, "features_float must not be empty"); err != nil {
		return fmt.Errorf("failed to validate features_float: %w", err)
	}
	seen := make(map[string]struct{}, len(c.FeaturesFloat))
	for i, f := range c.FeaturesFloat {
		if f == nil {
			return fmt.Errorf("failed to validate features_float at index %d: feature cannot be nil", i)
		}
		if err := f.Validate(); err != nil {
			return fmt.Errorf("failed to validate features_float at index %d: %w", i, err)
		}
		if _, dup := seen[f.Key]; dup {
			return fmt.Errorf("failed to validate features_float at index %d: duplicated key %q", i, f.Key)
		}
		seen[f.Key] = struct{}{}
	}
	return nil
}

// GetCreatedAt returns the feature vector creation timestamp.
func (c *ClientFeatures) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

// Table returns the lake table name ("targeting-finance-client-features").
func (c *ClientFeatures) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-features")
}

// SetDataset sets the dataset field for the features record.
func (c *ClientFeatures) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the features record.
func (c *ClientFeatures) SetIngestedAt(p string) {
	c.IngestedAt = p
}

// FeatureFloat represents a single named floating-point feature key-value pair.
type FeatureFloat struct {
	// Key is the unique feature name or identifier.
	Key string `json:"key" bigquery:"key"`
	// Value is the numerical value of the feature.
	Value float64 `json:"value" bigquery:"value"`
}

// Validate checks that the feature Key is not empty.
func (f *FeatureFloat) Validate() error {
	return tabledataz.Required("key", f.Key)
}
