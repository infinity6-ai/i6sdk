//go:generate go run -C ../../../mold . schemagen
package targetingfinancedataz

import (
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

type ClientEvent struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                       string    `json:"id" bigquery:"id"`
	Dataset                  *string   `json:"dataset" bigquery:"dataset"`
	StoreId                  string    `json:"store_id" bigquery:"store_id"`
	IngestedAt               string    `json:"ingested_at" bigquery:"ingested_at"`
	CreatedAt                time.Time `json:"created_at" bigquery:"created_at"`
	UserId                   string    `json:"user_id" bigquery:"user_id"`
	UserCd                   string    `json:"user_cd" bigquery:"user_cd"`
	UserVlSal                float64   `json:"user_vl_sal" bigquery:"user_vl_sal"`
	UserMnSal                float64   `json:"user_mn_sal" bigquery:"user_mn_sal"`
	UserMxSal                float64   `json:"user_mx_sal" bigquery:"user_mx_sal"`
	UserSmRmm                float64   `json:"user_sm_rmm" bigquery:"user_sm_rmm"`
	UserMdRmm                float64   `json:"user_md_rmm" bigquery:"user_md_rmm"`
	UserRiskScore            *float64  `json:"user_risk_score" bigquery:"user_risk_score"`
	UserVlCon                float64   `json:"user_vl_con" bigquery:"user_vl_con"`
	UserVlLim                float64   `json:"user_vl_lim" bigquery:"user_vl_lim"`
	UserPcCut                *float64  `json:"user_pc_cut" bigquery:"user_pc_cut"`
	EventTp                  string    `json:"event_tp" bigquery:"event_tp"`
	EventCh                  string    `json:"event_ch" bigquery:"event_ch"`
	EventDt                  float64   `json:"event_dt" bigquery:"event_dt"`
	EventOr                  int64     `json:"event_or" bigquery:"event_or"`
	DaysSinceLastEvent       int64     `json:"days_since_last_event" bigquery:"days_since_last_event"`
	DaysSinceLastSameProduct int64     `json:"days_since_last_same_product" bigquery:"days_since_last_same_product"`
	ItemId                   string    `json:"item_id" bigquery:"item_id"`
	ItemPz                   float64   `json:"item_pz" bigquery:"item_pz"`
	ItemTx                   float64   `json:"item_tx" bigquery:"item_tx"`
	ItemTpLin                string    `json:"item_tp_lin" bigquery:"item_tp_lin"`
	ItemTpSub                *string   `json:"item_tp_sub" bigquery:"item_tp_sub"`
	ItemVlCon                float64   `json:"item_vl_con" bigquery:"item_vl_con"`
}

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

func (c *ClientEvent) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

func (c *ClientEvent) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-events")
}

func (c *ClientEvent) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

func (c *ClientEvent) SetIngestedAt(p string) {
	c.IngestedAt = p
}
