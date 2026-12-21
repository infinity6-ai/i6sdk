// Package platpipez holds platform pipes, which run on any solution.
package platpipez

import (
	"fmt"
	"strconv"
	"strings"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
)

// ClearStoreTestPrefix is the store id prefix that can be cleared without force.
const ClearStoreTestPrefix = "test"

// ClearStore deletes all lake data of one store, keeping its registration.
type ClearStore struct {
	Dataset string `json:"dataset"`
	StoreId string `json:"store_id"`
	DryRun  bool   `json:"dry_run"`
	Force   bool   `json:"force"`
}

func (c *ClearStore) SolutionDomain() solutiondomain.SolutionDomain {
	return solutiondomain.PlatPlat
}

func (c *ClearStore) Pipename() string {
	return "clear-store-pipeline"
}

func (c *ClearStore) Concurrent() string {
	return fmt.Sprintf("a.%s.d.%s.s.%s", c.Pipename(), c.Dataset, c.StoreId)
}

func (c *ClearStore) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = ds.String()
}

func (c *ClearStore) Params() map[string]string {
	return map[string]string{
		"dataset":  c.Dataset,
		"store_id": c.StoreId,
		"dry_run":  strconv.FormatBool(c.DryRun),
		"force":    strconv.FormatBool(c.Force),
	}
}

// Validate checks the store id and requires force for stores not starting with "test".
func (c *ClearStore) Validate() error {
	return ValidateClearStore(c.StoreId, c.Force)
}

func ValidateClearStore(storeId string, force bool) error {
	if storeId == "" {
		return fmt.Errorf("store_id is required")
	}
	if _, err := storeid.Parse(storeId); err != nil {
		return fmt.Errorf("invalid store_id %q: %w", storeId, err)
	}
	if !strings.HasPrefix(storeId, ClearStoreTestPrefix) && !force {
		return fmt.Errorf("store_id %q does not start with %q: force=true is required", storeId, ClearStoreTestPrefix)
	}
	return nil
}

func (c *ClearStore) Schema() *schemaz.Schema {
	return &schemaz.Schema{
		Object: func(read bool) map[string]*schemaz.Schema {
			return map[string]*schemaz.Schema{
				"store_id": {
					Desc:  &schemaz.Desc{Summary: "Store whose data is deleted."},
					Field: func() any { return &c.StoreId },
				},
				"dry_run": {
					Desc:  &schemaz.Desc{Summary: "Only log the partitions that would be deleted."},
					Field: func() any { return &c.DryRun },
				},
				"force": {
					Desc:  &schemaz.Desc{Summary: "Required when the store id does not start with test."},
					Field: func() any { return &c.Force },
				},
			}
		},
	}
}
