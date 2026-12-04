//go:generate go run -C ../../../mold . schemagen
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

type ClientFeatures struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                                string          `json:"id" bigquery:"id"`
	Dataset                           *string         `json:"dataset" bigquery:"dataset"`
	StoreId                           string          `json:"store_id" bigquery:"store_id"`
	IngestedAt                        string          `json:"ingested_at" bigquery:"ingested_at"`
	CreatedAt                         time.Time       `json:"created_at" bigquery:"created_at"`
	FeaturesFloat                     []*FeatureFloat `json:"features_float" bigquery:"features_float"`
}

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

func (c *ClientFeatures) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

func (c *ClientFeatures) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-features")
}

func (c *ClientFeatures) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

func (c *ClientFeatures) SetIngestedAt(p string) {
	c.IngestedAt = p
}

type FeatureFloat struct {
	Key   string  `json:"key" bigquery:"key"`
	Value float64 `json:"value" bigquery:"value"`
}

func (f *FeatureFloat) Validate() error {
	return tabledataz.Required("key", f.Key)
}
