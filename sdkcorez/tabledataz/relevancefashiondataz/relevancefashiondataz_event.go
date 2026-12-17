package relevancefashiondataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// EventPartitions models partition filters for lake events matching Func.Req.
type EventPartitions struct {
	// StoreId is the identifier of the store where the event occurred.
	StoreId string `json:"store_id" bigquery:"store_id"`
}

// EventParams models interaction parameters matching Func.Req.
type EventParams struct {
	// SessionId is the user browsing session identifier.
	SessionId *string `json:"session_id,omitempty" bigquery:"session_id,nullable"`
	// DisplayId is the optional showcase or display identifier where recommendations were presented.
	DisplayId *string `json:"display_id,omitempty" bigquery:"display_id,nullable"`
	// UserId is the optional identifier of the user who performed the action.
	UserId    *string `json:"user_id,omitempty" bigquery:"user_id,nullable"`
}

// Event represents an interaction event in the Relevance Fashion domain.
//
// Validation rules:
//   - ID, StoreId, and CreatedAt are required.
//   - Exactly one event payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow, InferPreSelect, InferPostSelect) must be set.
//   - SessionId, DisplayId, and UserId are optional.
//   - Dataset and IngestedAt are read-only fields populated by the system during ingestion.
type Event struct {
	// UnimplementedTableData can be embedded to satisfy the TableData interface.
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the event.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// Partitions provides partition filters matching Func.Req.
	Partitions *EventPartitions `json:"partitions,omitempty" bigquery:"partitions,nullable"`
	// Params provides session parameters matching Func.Req.
	Params *EventParams `json:"params,omitempty" bigquery:"params,nullable"`
	// StoreId is the identifier of the store where the event occurred.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// SessionId is the user browsing session identifier.
	//
	// Deprecated: Use Params.SessionId instead.
	SessionId *string `json:"session_id,omitempty" bigquery:"session_id,nullable"`
	// DisplayId is the optional showcase or display identifier where recommendations were presented.
	//
	// Deprecated: Use Params.DisplayId instead.
	DisplayId *string `json:"display_id,omitempty" bigquery:"display_id,nullable"`
	// UserId is the optional identifier of the user who performed the action.
	//
	// Deprecated: Use Params.UserId instead.
	UserId *string `json:"user_id,omitempty" bigquery:"user_id,nullable"`
	// Click is the payload for product click events.
	Click *Click `json:"click,omitempty" bigquery:"click,nullable"`
	// AddToCart is the payload for add-to-cart events.
	AddToCart *AddToCart `json:"add_to_cart,omitempty" bigquery:"add_to_cart,nullable"`
	// RemoveFromCart is the payload for remove-from-cart events.
	RemoveFromCart *RemoveFromCart `json:"remove_from_cart,omitempty" bigquery:"remove_from_cart,nullable"`
	// Search is the payload for search query events.
	Search *Search `json:"search,omitempty" bigquery:"search,nullable"`
	// Purchase is the payload for purchase or order completion events.
	Purchase *Purchase `json:"purchase,omitempty" bigquery:"purchase,nullable"`
	// Recraw is the payload for raw recommendation model output events.
	//
	// Deprecated: Use InferEventFbt instead.
	Recraw *Recraw `json:"recraw,omitempty" bigquery:"recraw,nullable"`
	// Recshow is the payload for recommendation display or impression events.
	//
	// Deprecated: Use InferEventFbt instead.
	Recshow *Recshow `json:"recshow,omitempty" bigquery:"recshow,nullable"`
	// InferPreSelect is the payload for raw ML model recommendation candidate scoring.
	//
	// Deprecated: Use InferEventFbt instead.
	InferPreSelect *InferPreSelect `json:"infer_pre_select,omitempty" bigquery:"infer_pre_select,nullable"`
	// InferPostSelect is the payload for displayed recommendations after filtering and hydration.
	//
	// Deprecated: Use InferEventFbt instead.
	InferPostSelect *InferPostSelect `json:"infer_post_select,omitempty" bigquery:"infer_post_select,nullable"`
	// CreatedAt is the timestamp when the event occurred.
	CreatedAt time.Time `json:"created_at" bigquery:"created_at"`
	// IngestedAt is the timestamp when the event was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
}

// Validate checks that required fields and exactly one event payload are present and valid.
func (e *Event) Validate() error {
	if err := validation.StrNotEmpty(e.ID, "id is required"); err != nil {
		return fmt.Errorf("failed to validate id: %w", err)
	}

	if e.StoreId == "" && e.Partitions != nil {
		e.StoreId = e.Partitions.StoreId
	}
	if err := validation.StrNotEmpty(e.StoreId, "store_id is required"); err != nil {
		return fmt.Errorf("failed to validate store_id: %w", err)
	}

	if err := validation.False(e.CreatedAt.IsZero(), "created_at is required"); err != nil {
		return fmt.Errorf("failed to validate created_at: %w", err)
	}

	payloadCount := 0
	if e.Click != nil {
		payloadCount++
	}
	if e.AddToCart != nil {
		payloadCount++
	}
	if e.RemoveFromCart != nil {
		payloadCount++
	}
	if e.Search != nil {
		payloadCount++
	}
	if e.Purchase != nil {
		payloadCount++
	}
	if e.Recraw != nil {
		payloadCount++
	}
	if e.Recshow != nil {
		payloadCount++
	}
	if e.InferPreSelect != nil {
		payloadCount++
	}
	if e.InferPostSelect != nil {
		payloadCount++
	}

	if err := validation.Equal(1, payloadCount, "exactly one event payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow, InferPreSelect, InferPostSelect) must be set"); err != nil {
		return fmt.Errorf("failed to validate event payload: %w", err)
	}

	if e.Click != nil {
		if err := e.Click.Validate(); err != nil {
			return fmt.Errorf("failed to validate click: %w", err)
		}
	}
	if e.AddToCart != nil {
		if err := e.AddToCart.Validate(); err != nil {
			return fmt.Errorf("failed to validate add_to_cart: %w", err)
		}
	}
	if e.RemoveFromCart != nil {
		if err := e.RemoveFromCart.Validate(); err != nil {
			return fmt.Errorf("failed to validate remove_from_cart: %w", err)
		}
	}
	if e.Search != nil {
		if err := e.Search.Validate(); err != nil {
			return fmt.Errorf("failed to validate search: %w", err)
		}
	}
	if e.Purchase != nil {
		if err := e.Purchase.Validate(); err != nil {
			return fmt.Errorf("failed to validate purchase: %w", err)
		}
	}
	if e.Recraw != nil {
		if err := e.Recraw.Validate(); err != nil {
			return fmt.Errorf("failed to validate recraw: %w", err)
		}
	}
	if e.Recshow != nil {
		if err := e.Recshow.Validate(); err != nil {
			return fmt.Errorf("failed to validate recshow: %w", err)
		}
	}
	if e.InferPreSelect != nil {
		if err := e.InferPreSelect.Validate(); err != nil {
			return fmt.Errorf("failed to validate infer_pre_select: %w", err)
		}
	}
	if e.InferPostSelect != nil {
		if err := e.InferPostSelect.Validate(); err != nil {
			return fmt.Errorf("failed to validate infer_post_select: %w", err)
		}
	}
	return nil
}

// GetCreatedAt returns the event creation timestamp.
func (c *Event) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

// Table returns the lake table name ("relevance-fashion-event").
func (e *Event) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("relevance-fashion-event")
}

// SetDataset sets the dataset field for the event record.
func (e *Event) SetDataset(ds lakedsz.Dataset) {
	e.Dataset = new(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the event record.
func (e *Event) SetIngestedAt(p string) {
	e.IngestedAt = p
}

// Click represents a product click interaction event.
type Click struct {
	// Price is the product/SKU price at the time of the click (must be non-negative).
	Price float64 `json:"price" bigquery:"price"`
	// SkuId is the SKU identifier that was clicked.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
}

// Validate checks that SkuId is not empty and Price is non-negative.
func (u *Click) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	return nil
}

// AddToCart represents an add-to-cart interaction event.
type AddToCart struct {
	// Price is the SKU price at the time of adding to cart (must be non-negative).
	Price float64 `json:"price" bigquery:"price"`
	// SkuId is the SKU identifier added to the cart.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
}

// Validate checks that SkuId is not empty and Price is non-negative.
func (u *AddToCart) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	return nil
}

// RemoveFromCart represents a remove-from-cart interaction event.
type RemoveFromCart struct {
	// Price is the SKU price at the time of removal (must be non-negative).
	Price float64 `json:"price" bigquery:"price"`
	// SkuId is the SKU identifier removed from the cart.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
}

// Validate checks that SkuId is not empty and Price is non-negative.
func (u *RemoveFromCart) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	return nil
}

// Search represents an on-site search query event.
type Search struct {
	// Text is the search query text entered by the user.
	Text string `json:"text" bigquery:"text"`
}

// Validate checks that Text is not empty.
func (u *Search) Validate() error {
	if err := validation.StrNotEmpty(u.Text, "text is required"); err != nil {
		return fmt.Errorf("failed to validate text: %w", err)
	}
	return nil
}

// Purchase represents a completed order or transaction event.
type Purchase struct {
	// OrderId is the unique identifier for the purchase order.
	OrderId string `json:"order_id" bigquery:"order_id"`
	// Skus is the list of purchased SKU items in the order.
	Skus []*PurchaseSku `json:"skus" bigquery:"skus"`
}

// Validate checks that OrderId is not empty and all SKUs are valid.
func (u *Purchase) Validate() error {
	if err := validation.StrNotEmpty(u.OrderId, "order_id is required"); err != nil {
		return fmt.Errorf("failed to validate order_id: %w", err)
	}
	if err := validation.NotEmpty(u.Skus, "skus must not be empty"); err != nil {
		return fmt.Errorf("failed to validate skus: %w", err)
	}
	for i, sku := range u.Skus {
		if sku == nil {
			return fmt.Errorf("failed to validate sku at index %d: sku cannot be nil", i)
		}
		if err := sku.Validate(); err != nil {
			return fmt.Errorf("failed to validate sku at index %d: %w", i, err)
		}
	}
	return nil
}

// PurchaseSku represents an individual SKU line item in a purchase.
type PurchaseSku struct {
	// SkuId is the purchased SKU identifier.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
	// Qtty is the quantity purchased (must be greater than 0).
	Qtty int64 `json:"qtty" bigquery:"qtty"`
	// UnitPrice is the unit price of the SKU (must be non-negative).
	UnitPrice float64 `json:"unit_price" bigquery:"unit_price"`
}

// Validate checks that SkuId is not empty, Qtty > 0, and UnitPrice >= 0.
func (u *PurchaseSku) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.UnitPrice, 0.0, "unit_price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate unit_price: %w", err)
	}
	if err := validation.Greater(u.Qtty, int64(0), "qtty must be greater than 0"); err != nil {
		return fmt.Errorf("failed to validate qtty: %w", err)
	}
	return nil
}

// Recraw represents raw recommendation predictions generated by a model.
//
// Deprecated: Use InferEventFbt instead.
type Recraw struct {
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id" bigquery:"rec_id"`
	// ModelId is the identifier of the recommendation model.
	ModelId string `json:"model_id" bigquery:"model_id"`
	// ModelVersion is the version string of the model.
	ModelVersion string `json:"model_version" bigquery:"model_version"`
	// Payload is the raw model recommendation output data.
	Payload string `json:"payload" bigquery:"payload"`
}

// Validate checks that RecId, ModelId, and Payload are not empty.
func (u *Recraw) Validate() error {
	if err := validation.StrNotEmpty(u.RecId, "rec_id is required"); err != nil {
		return fmt.Errorf("failed to validate rec_id: %w", err)
	}
	if err := validation.StrNotEmpty(u.ModelId, "model_id is required"); err != nil {
		return fmt.Errorf("failed to validate model_id: %w", err)
	}
	if err := validation.StrNotEmpty(u.Payload, "payload is required"); err != nil {
		return fmt.Errorf("failed to validate payload: %w", err)
	}
	return nil
}

// Recshow represents an impression of recommendations displayed to a user.
//
// Deprecated: Use InferEventFbt instead.
type Recshow struct {
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id" bigquery:"rec_id"`
	// ModelId is the identifier of the recommendation model.
	ModelId string `json:"model_id" bigquery:"model_id"`
	// ModelVersion is the version string of the model.
	ModelVersion string `json:"model_version" bigquery:"model_version"`
	// Payload is the recommendation display payload data.
	Payload string `json:"payload" bigquery:"payload"`
}

// Validate checks that RecId and Payload are not empty.
func (u *Recshow) Validate() error {
	if err := validation.StrNotEmpty(u.RecId, "rec_id is required"); err != nil {
		return fmt.Errorf("failed to validate rec_id: %w", err)
	}
	if err := validation.StrNotEmpty(u.Payload, "payload is required"); err != nil {
		return fmt.Errorf("failed to validate payload: %w", err)
	}
	return nil
}

// InferSku represents an individual SKU identifier within an inference result.
//
// Deprecated: Use InferEventFbtSku instead.
type InferSku struct {
	// SkuId is the SKU identifier.
	SkuId string `json:"sku_id" bigquery:"sku_id"`
}

// Validate checks that SkuId is not empty.
func (u *InferSku) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	return nil
}

// InferResult represents a single recommendation rating and matching SKUs.
//
// Deprecated: Use InferEventFbtResult instead.
type InferResult struct {
	// Rating is the association or prediction rating score.
	Rating float64 `json:"rating" bigquery:"rating"`
	// Skus is the list of matching SKUs.
	Skus []*InferSku `json:"skus" bigquery:"skus"`
}

// Validate checks that matching SKUs are valid.
func (u *InferResult) Validate() error {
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

// InferModel identifies the recommendation machine learning model and version.
//
// Deprecated: Use InferEventFbt instead.
type InferModel struct {
	// Id is the identifier of the recommendation model.
	Id string `json:"id" bigquery:"id"`
	// Version is the version string of the model.
	Version string `json:"version" bigquery:"version"`
}

// Validate checks that Id is not empty.
func (u *InferModel) Validate() error {
	if err := validation.StrNotEmpty(u.Id, "id is required"); err != nil {
		return fmt.Errorf("failed to validate id: %w", err)
	}
	return nil
}

// InferPreSelectPayload represents raw model recommendation predictions generated by an ML model.
//
// Deprecated: Use InferEventFbtPreSelect instead.
type InferPreSelectPayload struct {
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id,omitempty" bigquery:"rec_id,nullable"`
	// Results is the list of raw recommendation results evaluated by the model.
	Results []*InferResult `json:"results,omitempty" bigquery:"results,nullable"`
}

// Validate checks that RecId is not empty and results are valid.
func (u *InferPreSelectPayload) Validate() error {
	if err := validation.StrNotEmpty(u.RecId, "rec_id is required"); err != nil {
		return fmt.Errorf("failed to validate rec_id: %w", err)
	}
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

// InferPreSelect encapsulates model identity and candidate predictions.
//
// Deprecated: Use InferEventFbt instead.
type InferPreSelect struct {
	// Model is the recommendation model specification.
	Model *InferModel `json:"model" bigquery:"model"`
	// Payload contains candidate recommendations generated by the model.
	Payload *InferPreSelectPayload `json:"payload,omitempty" bigquery:"payload,nullable"`
}

// Validate checks that Model and Payload are not nil and valid.
func (u *InferPreSelect) Validate() error {
	if u.Model == nil {
		return fmt.Errorf("model is required")
	}
	if err := u.Model.Validate(); err != nil {
		return fmt.Errorf("failed to validate model: %w", err)
	}
	if u.Payload == nil {
		return fmt.Errorf("payload is required")
	}
	if err := u.Payload.Validate(); err != nil {
		return fmt.Errorf("failed to validate payload: %w", err)
	}
	return nil
}

// InferPostSelectPayload represents presentation selection metadata post business filtering.
//
// Deprecated: Use InferEventFbtPostSelect instead.
type InferPostSelectPayload struct {
	// RecId is the recommendation generation identifier.
	RecId string `json:"rec_id,omitempty" bigquery:"rec_id,nullable"`
	// SelectedSkuIds is the list of SKU IDs selected for display to the user.
	SelectedSkuIds []string `json:"selected_sku_ids,omitempty" bigquery:"selected_sku_ids,nullable"`
	// UnavailableSkuIds is the list of SKU IDs filtered out due to inventory or business rules.
	UnavailableSkuIds []string `json:"unavailable_sku_ids,omitempty" bigquery:"unavailable_sku_ids,nullable"`
}

// Validate checks that RecId is not empty.
func (u *InferPostSelectPayload) Validate() error {
	if err := validation.StrNotEmpty(u.RecId, "rec_id is required"); err != nil {
		return fmt.Errorf("failed to validate rec_id: %w", err)
	}
	return nil
}

// InferPostSelect encapsulates model identity and presentation-filtered recommendation metadata.
//
// Deprecated: Use InferEventFbt instead.
type InferPostSelect struct {
	// Model is the recommendation model specification.
	Model *InferModel `json:"model" bigquery:"model"`
	// Payload contains recommendation selection metadata post business filtering.
	Payload *InferPostSelectPayload `json:"payload,omitempty" bigquery:"payload,nullable"`
}

// Validate checks that Model and Payload are not nil and valid.
func (u *InferPostSelect) Validate() error {
	if u.Model == nil {
		return fmt.Errorf("model is required")
	}
	if err := u.Model.Validate(); err != nil {
		return fmt.Errorf("failed to validate model: %w", err)
	}
	if u.Payload == nil {
		return fmt.Errorf("payload is required")
	}
	if err := u.Payload.Validate(); err != nil {
		return fmt.Errorf("failed to validate payload: %w", err)
	}
	return nil
}
