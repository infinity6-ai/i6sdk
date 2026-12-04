//go:generate go run -C ../../../mold . schemagen
package relevancefashiondataz

import (
	"fmt"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

// Event represents an interaction event in the Relevance Fashion domain.
//
// Validation rules:
//   - ID, StoreId, SessionId, and CreatedAt are required.
//   - Exactly one event payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow) must be set.
//   - DisplayId and UserId are optional.
//   - Dataset and IngestedAt are read-only fields populated by the system during ingestion.
type Event struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                                string   `json:"id" bigquery:"id"`
	Dataset                           *string  `json:"dataset" bigquery:"dataset"`
	StoreId                           string   `json:"store_id" bigquery:"store_id"`
	SessionId                         string   `json:"session_id" bigquery:"session_id"`
	DisplayId                         *string  `json:"display_id" bigquery:"display_id"`
	UserId                            *string  `json:"user_id" bigquery:"user_id"`
	Click                             *Click              `json:"click,omitempty" bigquery:"click,nullable"`
	AddToCart                         *AddToCart          `json:"add_to_cart,omitempty" bigquery:"add_to_cart,nullable"`
	RemoveFromCart                    *RemoveFromCart     `json:"remove_from_cart,omitempty" bigquery:"remove_from_cart,nullable"`
	Search                            *Search             `json:"search,omitempty" bigquery:"search,nullable"`
	Purchase                          *Purchase           `json:"purchase,omitempty" bigquery:"purchase,nullable"`
	Recraw                            *Recraw             `json:"recraw,omitempty" bigquery:"recraw,nullable"`
	Recshow                           *Recshow            `json:"recshow,omitempty" bigquery:"recshow,nullable"`
	CreatedAt                         time.Time           `json:"created_at" bigquery:"created_at"`
	IngestedAt                        string              `json:"ingested_at" bigquery:"ingested_at"`
}

func (e *Event) Validate() error {
	if err := validation.StrNotEmpty(e.ID, "id is required"); err != nil {
		return fmt.Errorf("failed to validate id: %w", err)
	}
	if err := validation.StrNotEmpty(e.StoreId, "store_id is required"); err != nil {
		return fmt.Errorf("failed to validate store_id: %w", err)
	}
	if err := validation.StrNotEmpty(e.SessionId, "session_id is required"); err != nil {
		return fmt.Errorf("failed to validate session_id: %w", err)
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

	if err := validation.Equal(1, payloadCount, "exactly one event payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow) must be set"); err != nil {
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
	return nil
}

func (c *Event) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

func (e *Event) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("relevance-fashion-event")
}

func (e *Event) SetDataset(ds lakedsz.Dataset) {
	e.Dataset = tabledataz.NewBqNullString(ds.Get())
}

func (e *Event) SetIngestedAt(p string) {
	e.IngestedAt = p
}

type Click struct {
	Price float64 `json:"price" bigquery:"price"`
	SkuId string  `json:"sku_id" bigquery:"sku_id"`
}

func (u *Click) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	return nil
}

type AddToCart struct {
	Price float64 `json:"price" bigquery:"price"`
	SkuId string  `json:"sku_id" bigquery:"sku_id"`
}

func (u *AddToCart) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	return nil
}

type RemoveFromCart struct {
	Price float64 `json:"price" bigquery:"price"`
	SkuId string  `json:"sku_id" bigquery:"sku_id"`
}

func (u *RemoveFromCart) Validate() error {
	if err := validation.StrNotEmpty(u.SkuId, "sku_id is required"); err != nil {
		return fmt.Errorf("failed to validate sku_id: %w", err)
	}
	if err := validation.GreaterOrEqual(u.Price, 0.0, "price must be non-negative"); err != nil {
		return fmt.Errorf("failed to validate price: %w", err)
	}
	return nil
}

type Search struct {
	Text string `json:"text" bigquery:"text"`
}

func (u *Search) Validate() error {
	if err := validation.StrNotEmpty(u.Text, "text is required"); err != nil {
		return fmt.Errorf("failed to validate text: %w", err)
	}
	return nil
}

type Purchase struct {
	OrderId string         `json:"order_id" bigquery:"order_id"`
	Skus    []*PurchaseSku `json:"skus" bigquery:"skus"`
}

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

type PurchaseSku struct {
	SkuId     string  `json:"sku_id" bigquery:"sku_id"`
	Qtty      int64   `json:"qtty" bigquery:"qtty"`
	UnitPrice float64 `json:"unit_price" bigquery:"unit_price"`
}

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

type Recraw struct {
	RecId        string `json:"rec_id" bigquery:"rec_id"`
	ModelId      string `json:"model_id" bigquery:"model_id"`
	ModelVersion string `json:"model_version" bigquery:"model_version"`
	Payload      string `json:"payload" bigquery:"payload"`
}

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

type Recshow struct {
	RecId        string `json:"rec_id" bigquery:"rec_id"`
	ModelId      string `json:"model_id" bigquery:"model_id"`
	ModelVersion string `json:"model_version" bigquery:"model_version"`
	Payload      string `json:"payload" bigquery:"payload"`
}

func (u *Recshow) Validate() error {
	if err := validation.StrNotEmpty(u.RecId, "rec_id is required"); err != nil {
		return fmt.Errorf("failed to validate rec_id: %w", err)
	}
	if err := validation.StrNotEmpty(u.Payload, "payload is required"); err != nil {
		return fmt.Errorf("failed to validate payload: %w", err)
	}
	return nil
}
