package relevancefashiondataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// InferEventFbtSku represents a target SKU in recommendation request parameters or candidate results.
type InferEventFbtSku struct {
	// SkuId is the SKU identifier.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
}

// Validate checks that SkuId is not empty.
func (u *InferEventFbtSku) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	return nil
}

// InferEventFbtResult represents a single recommendation rating and matching SKUs.
type InferEventFbtResult struct {
	// Rating is the association or prediction rating score.
	Rating float64 `json:"rating" bigquery:"rating"`
	// Skus is the list of matching SKUs.
	Skus []*InferEventFbtSku `json:"skus,omitempty" bigquery:"skus,nullable"`
}

// Validate checks that matching SKUs are valid.
func (u *InferEventFbtResult) Validate() error {
	for i, s := range u.Skus {
		if s == nil {
			return fmt.Errorf("failed to validate sku at index %d: sku cannot be nil", i)
		}
		if err := s.Validate(); err != nil {
			return fmt.Errorf("failed to validate sku at index %d: %w", i, err)
		}
	}
	return nil
}

// InferEventFbtPartitions models model partition keys for FBT inference.
type InferEventFbtPartitions struct {
	// StoreId is the identifier of the store where the inference occurred.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// Version is the model version partition.
	Version string `json:"version,omitempty" bigquery:"version,nullable"`
}

// Validate checks that StoreId is not empty.
func (u *InferEventFbtPartitions) Validate() error {
	if err := validation.StrNotEmpty(u.StoreId, "store_id is required"); err != nil {
		return fmt.Errorf("failed to validate store_id: %w", err)
	}
	return nil
}

// InferEventFbtParams models recommendation request parameters for FBT inference.
type InferEventFbtParams struct {
	// SessionId is the user browsing session identifier.
	SessionId *string `json:"session_id,omitempty" bigquery:"session_id,nullable"`
	// UserId is the user identifier.
	UserId *string `json:"user_id,omitempty" bigquery:"user_id,nullable"`
	// DisplayId is the optional showcase or display identifier where recommendations were presented.
	DisplayId *string `json:"display_id,omitempty" bigquery:"display_id,nullable"`
	// Skus is the list of target SKUs to find matches for.
	Skus []*InferEventFbtSku `json:"skus,omitempty" bigquery:"skus,nullable"`
	// Limit is the optional maximum number of candidates.
	Limit int `json:"limit,omitempty" bigquery:"limit,nullable"`
}

// Validate checks that all target SKUs are valid.
func (u *InferEventFbtParams) Validate() error {
	for i, s := range u.Skus {
		if s == nil {
			return fmt.Errorf("failed to validate sku at index %d: sku cannot be nil", i)
		}
		if err := s.Validate(); err != nil {
			return fmt.Errorf("failed to validate sku at index %d: %w", i, err)
		}
	}
	return nil
}

// InferEventFbtPreSelect represents candidate recommendations evaluated by the model prior to business selection.
type InferEventFbtPreSelect struct {
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id,omitempty" bigquery:"rec_id,nullable"`
	// Results is the list of raw candidate results evaluated by the model.
	Results []*InferEventFbtResult `json:"results,omitempty" bigquery:"results,nullable"`
	// CreatedAt is the timestamp when pre-selection candidate generation occurred.
	CreatedAt *time.Time `json:"created_at,omitempty" bigquery:"created_at,nullable"`
}

// Validate checks that results are valid.
func (u *InferEventFbtPreSelect) Validate() error {
	for i, r := range u.Results {
		if r == nil {
			return fmt.Errorf("failed to validate result at index %d: result cannot be nil", i)
		}
		if err := r.Validate(); err != nil {
			return fmt.Errorf("failed to validate result at index %d: %w", i, err)
		}
	}
	return nil
}

// InferEventFbtPostSelect represents surviving items and stockouts post selection.
type InferEventFbtPostSelect struct {
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id,omitempty" bigquery:"rec_id,nullable"`
	// Results is the list of candidate results evaluated by the model.
	Results []*InferEventFbtResult `json:"results,omitempty" bigquery:"results,nullable"`
	// SelectedSkuIds is the list of SKU IDs selected for display to the user.
	SelectedSkuIds []string `json:"selected_sku_ids,omitempty" bigquery:"selected_sku_ids,nullable"`
	// UnavailableSkuIds is the list of SKU IDs filtered out due to inventory or business rules.
	UnavailableSkuIds []string `json:"unavailable_sku_ids,omitempty" bigquery:"unavailable_sku_ids,nullable"`
	// CreatedAt is the timestamp when post-selection business filtering occurred.
	CreatedAt *time.Time `json:"created_at,omitempty" bigquery:"created_at,nullable"`
}

// Validate checks that results are valid.
func (u *InferEventFbtPostSelect) Validate() error {
	for i, r := range u.Results {
		if r == nil {
			return fmt.Errorf("failed to validate result at index %d: result cannot be nil", i)
		}
		if err := r.Validate(); err != nil {
			return fmt.Errorf("failed to validate result at index %d: %w", i, err)
		}
	}
	return nil
}

// InferEventFbtError represents error information for an inference execution failure.
type InferEventFbtError struct {
	// Message is the error message describing the failure.
	Message string `json:"message" bigquery:"message"`
}

// Validate checks that Message is not empty.
func (u *InferEventFbtError) Validate() error {
	if err := validation.StrNotEmpty(u.Message, "message is required"); err != nil {
		return fmt.Errorf("failed to validate message: %w", err)
	}
	return nil
}

// InferEventFbt represents a machine learning inference event for the Relevance Fashion FBT model.
type InferEventFbt struct {
	// UnimplementedTableData can be embedded to satisfy the TableData interface.
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the event.
	ID string `json:"id" bigquery:"id"`
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id" bigquery:"rec_id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store where the inference occurred.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// ModelId is the identifier of the recommendation model.
	ModelId string `json:"model_id" bigquery:"model_id"`
	// ModelVersion is the version string of the model.
	ModelVersion string `json:"model_version" bigquery:"model_version"`
	// Partitions provides model partition keys.
	Partitions *InferEventFbtPartitions `json:"partitions,omitempty" bigquery:"partitions,nullable"`
	// Params provides recommendation request parameters.
	Params *InferEventFbtParams `json:"params,omitempty" bigquery:"params,nullable"`
	// PreSelect provides candidate model recommendation predictions.
	PreSelect *InferEventFbtPreSelect `json:"pre_select,omitempty" bigquery:"pre_select,nullable"`
	// PostSelect provides presentation-filtered recommendations.
	PostSelect *InferEventFbtPostSelect `json:"post_select,omitempty" bigquery:"post_select,nullable"`
	// Error provides error information if the inference failed.
	Error *InferEventFbtError `json:"error,omitempty" bigquery:"error,nullable"`
	// CreatedAt is the timestamp when the event occurred.
	CreatedAt time.Time `json:"created_at,omitempty" bigquery:"created_at"`
	// FinishedAt is the timestamp when the inference execution finished.
	FinishedAt *time.Time `json:"finished_at,omitempty" bigquery:"finished_at,nullable"`
	// IngestedAt is the timestamp when the event was ingested.
	IngestedAt string `json:"ingested_at,omitempty" bigquery:"ingested_at"`
}

// Validate checks that required fields (ID, RecId, StoreId, ModelId, ModelVersion) and nested components are valid.
func (e *InferEventFbt) Validate() error {
	if err := validation.StrNotEmpty(e.ID, "id is required"); err != nil {
		return fmt.Errorf("failed to validate id: %w", err)
	}

	if err := validation.StrNotEmpty(e.RecId, "rec_id is required"); err != nil {
		return fmt.Errorf("failed to validate rec_id: %w", err)
	}

	storeId := e.StoreId
	if storeId == "" && e.Partitions != nil {
		storeId = e.Partitions.StoreId
	}
	if err := validation.StrNotEmpty(storeId, "store_id is required"); err != nil {
		return fmt.Errorf("failed to validate store_id: %w", err)
	}

	if err := validation.StrNotEmpty(e.ModelId, "model_id is required"); err != nil {
		return fmt.Errorf("failed to validate model_id: %w", err)
	}

	modelVersion := e.ModelVersion
	if modelVersion == "" && e.Partitions != nil {
		modelVersion = e.Partitions.Version
	}
	if err := validation.StrNotEmpty(modelVersion, "model_version is required"); err != nil {
		return fmt.Errorf("failed to validate model_version: %w", err)
	}

	if e.Partitions != nil {
		if err := e.Partitions.Validate(); err != nil {
			return fmt.Errorf("failed to validate partitions: %w", err)
		}
	}
	if e.Params != nil {
		if err := e.Params.Validate(); err != nil {
			return fmt.Errorf("failed to validate params: %w", err)
		}
	}
	if e.PreSelect != nil {
		if err := e.PreSelect.Validate(); err != nil {
			return fmt.Errorf("failed to validate pre_select: %w", err)
		}
	}
	if e.PostSelect != nil {
		if err := e.PostSelect.Validate(); err != nil {
			return fmt.Errorf("failed to validate post_select: %w", err)
		}
	}
	if e.Error != nil {
		if err := e.Error.Validate(); err != nil {
			return fmt.Errorf("failed to validate error: %w", err)
		}
	}
	return nil
}

// GetCreatedAt returns the event creation timestamp.
func (e *InferEventFbt) GetCreatedAt() *time.Time {
	if e.CreatedAt.IsZero() {
		return nil
	}
	return &e.CreatedAt
}

// GetFinishedAt returns the inference completion timestamp.
func (e *InferEventFbt) GetFinishedAt() *time.Time {
	return e.FinishedAt
}

// Table returns the lake table name ("relevance-fashion-infer-event-fbt").
func (e *InferEventFbt) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("relevance-fashion-infer-event-fbt")
}

// SetDataset sets the dataset field for the event record.
func (e *InferEventFbt) SetDataset(ds lakedsz.Dataset) {
	e.Dataset = new(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the event record.
func (e *InferEventFbt) SetIngestedAt(p string) {
	e.IngestedAt = p
}
