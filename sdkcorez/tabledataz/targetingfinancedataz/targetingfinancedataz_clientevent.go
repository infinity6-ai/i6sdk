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

// ClientEvent represents a client transaction or interaction event in the Targeting Finance domain.
type ClientEvent struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the event record.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store where the event occurred.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
	// CreatedAt is the timestamp when the event was recorded.
	CreatedAt time.Time `json:"created_at" bigquery:"created_at"`
	// UserId is the unique identifier of the client.
	UserId string `json:"user_id" bigquery:"user_id"`
	// UserCd is the client code or reference identifier.
	UserCd string `json:"user_cd" bigquery:"user_cd"`
	// UserVlSal is the client's current salary value.
	UserVlSal float64 `json:"user_vl_sal" bigquery:"user_vl_sal"`
	// UserMnSal is the client's minimum recorded salary value.
	UserMnSal float64 `json:"user_mn_sal" bigquery:"user_mn_sal"`
	// UserMxSal is the client's maximum recorded salary value.
	UserMxSal float64 `json:"user_mx_sal" bigquery:"user_mx_sal"`
	// UserSmRmm is the sum of the client's monthly income.
	UserSmRmm float64 `json:"user_sm_rmm" bigquery:"user_sm_rmm"`
	// UserMdRmm is the median or mean monthly income of the client.
	UserMdRmm float64 `json:"user_md_rmm" bigquery:"user_md_rmm"`
	// UserRiskScore is the optional credit risk score of the client.
	UserRiskScore *float64 `json:"user_risk_score" bigquery:"user_risk_score"`
	// UserVlCon is the consumed credit or loan balance.
	UserVlCon float64 `json:"user_vl_con" bigquery:"user_vl_con"`
	// UserVlLim is the client's credit limit.
	UserVlLim float64 `json:"user_vl_lim" bigquery:"user_vl_lim"`
	// UserPcCut is the client's credit limit cut percentage.
	UserPcCut *float64 `json:"user_pc_cut" bigquery:"user_pc_cut"`
	// EventTp is the event type or interaction category.
	EventTp string `json:"event_tp" bigquery:"event_tp"`
	// EventCh is the interaction channel (e.g. mobile, web, branch).
	EventCh string `json:"event_ch" bigquery:"event_ch"`
	// EventDt is the numeric event date or timestamp representation.
	EventDt float64 `json:"event_dt" bigquery:"event_dt"`
	// EventOr is the event sequence or order index.
	EventOr int64 `json:"event_or" bigquery:"event_or"`
	// DaysSinceLastEvent is the number of days elapsed since the client's previous event.
	DaysSinceLastEvent int64 `json:"days_since_last_event" bigquery:"days_since_last_event"`
	// DaysSinceLastSameProduct is the number of days elapsed since the client's previous interaction with the same product.
	DaysSinceLastSameProduct int64 `json:"days_since_last_same_product" bigquery:"days_since_last_same_product"`
	// ItemId is the product or item identifier associated with the event.
	ItemId string `json:"item_id" bigquery:"item_id"`
	// ItemPz is the item term or duration (prazo).
	ItemPz float64 `json:"item_pz" bigquery:"item_pz"`
	// ItemTx is the item interest rate or fee (taxa).
	ItemTx float64 `json:"item_tx" bigquery:"item_tx"`
	// ItemTpLin is the product line type.
	ItemTpLin string `json:"item_tp_lin" bigquery:"item_tp_lin"`
	// ItemTpSub is the optional product sub-line or sub-category type.
	ItemTpSub *string `json:"item_tp_sub" bigquery:"item_tp_sub"`
	// ItemVlCon is the contract or transaction value for the item.
	ItemVlCon float64 `json:"item_vl_con" bigquery:"item_vl_con"`
}

// Validate checks that required fields and length constraints are satisfied.
func (c *ClientEvent) Validate() error {
	_, err := storeid.Parse(c.StoreId)
	return tabledataz.FirstError(
		tabledataz.Required("id", c.ID),
		tabledataz.RequiredTime("created_at", c.CreatedAt),
		err,
		tabledataz.Str("user_id", c.UserId, 255),
		tabledataz.Str("user_cd", c.UserCd, 255),
		tabledataz.Str("event_tp", c.EventTp, 255),
		tabledataz.Str("event_ch", c.EventCh, 255),
		tabledataz.Str("item_id", c.ItemId, 255),
		tabledataz.Str("item_tp_lin", c.ItemTpLin, 255),
		tabledataz.NullMaxLen("item_tp_sub", c.ItemTpSub, 255),
	)
}

// GetCreatedAt returns the event creation timestamp.
func (c *ClientEvent) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

// Table returns the lake table name ("targeting-finance-client-events").
func (c *ClientEvent) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-events")
}

// SetDataset sets the dataset field for the event record.
func (c *ClientEvent) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the event record.
func (c *ClientEvent) SetIngestedAt(p string) {
	c.IngestedAt = p
}
