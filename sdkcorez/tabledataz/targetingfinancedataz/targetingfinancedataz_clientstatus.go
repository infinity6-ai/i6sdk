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

// ClientStatus represents a snapshot of client financial, credit, and demographic status attributes in the Targeting Finance domain.
type ClientStatus struct {
	tabledataz.UnimplementedTableData `json:"-"`
	// ID is the unique identifier for the client status record.
	ID string `json:"id" bigquery:"id"`
	// Dataset is the target dataset name populated during ingestion.
	Dataset *string `json:"dataset" bigquery:"dataset"`
	// StoreId is the identifier of the store owning this client record.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// IngestedAt is the timestamp when the record was ingested.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
	// CreatedAt is the timestamp when the client status snapshot was recorded.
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
	// UserMnRmm is the minimum monthly income of the client.
	UserMnRmm float64 `json:"user_mn_rmm" bigquery:"user_mn_rmm"`
	// UserVlIrf is the client's income tax withholding amount.
	UserVlIrf float64 `json:"user_vl_irf" bigquery:"user_vl_irf"`
	// UserVlEmp is the client's total loan or financing amount.
	UserVlEmp float64 `json:"user_vl_emp" bigquery:"user_vl_emp"`
	// UserVlEpg is the optional loan amount already paid.
	UserVlEpg *float64 `json:"user_vl_epg" bigquery:"user_vl_epg"`
	// UserNrDep is the number of dependents.
	UserNrDep int64 `json:"user_nr_dep" bigquery:"user_nr_dep"`
	// UserNrCad is the optional count of credit cards or registered contracts.
	UserNrCad *int64 `json:"user_nr_cad" bigquery:"user_nr_cad"`
	// UserVlCad is the optional total value of registered cards or contracts.
	UserVlCad *float64 `json:"user_vl_cad" bigquery:"user_vl_cad"`
	// UserSgGen is the gender abbreviation or code.
	UserSgGen string `json:"user_sg_gen" bigquery:"user_sg_gen"`
	// UserTpRen is the income or taxpayer type ("pf" for individual, "pj" for entity).
	UserTpRen string `json:"user_tp_ren" bigquery:"user_tp_ren"`
	// UserFlCon indicates whether the client has active loan agreements (0 or 1).
	UserFlCon int64 `json:"user_fl_con" bigquery:"user_fl_con"`
	// UserCdSuf is the state or federation unit abbreviation code.
	UserCdSuf string `json:"user_cd_suf" bigquery:"user_cd_suf"`
	// UserCdMun is the municipality code or name.
	UserCdMun string `json:"user_cd_mun" bigquery:"user_cd_mun"`
	// UserPrCep is the optional postal code prefix.
	UserPrCep *string `json:"user_pr_cep" bigquery:"user_pr_cep"`
	// UserFlCco indicates whether the client has an active checking account (0 or 1).
	UserFlCco int64 `json:"user_fl_cco" bigquery:"user_fl_cco"`
	// UserCdSeg is the client segment or classification code.
	UserCdSeg string `json:"user_cd_seg" bigquery:"user_cd_seg"`
	// UserDsAcopen is the number of days since account opening.
	UserDsAcopen int64 `json:"user_ds_acopen" bigquery:"user_ds_acopen"`
	// UserVlLim is the client's credit limit.
	UserVlLim float64 `json:"user_vl_lim" bigquery:"user_vl_lim"`
	// UserVlCon is the consumed credit or loan balance.
	UserVlCon float64 `json:"user_vl_con" bigquery:"user_vl_con"`
	// UserFlCar indicates whether the client has a credit card (0 or 1).
	UserFlCar int64 `json:"user_fl_car" bigquery:"user_fl_car"`
	// UserVlCar is the credit card balance or invoice amount.
	UserVlCar float64 `json:"user_vl_car" bigquery:"user_vl_car"`
	// UserVlCut is the credit utilization limit or cut value.
	UserVlCut float64 `json:"user_vl_cut" bigquery:"user_vl_cut"`
	// UserPcCut is the optional credit cut percentage string.
	UserPcCut *string `json:"user_pc_cut" bigquery:"user_pc_cut"`
	// UserMdTcr is the median credit card transaction rate or value.
	UserMdTcr float64 `json:"user_md_tcr" bigquery:"user_md_tcr"`
	// UserPqTcr is the first quartile credit card transaction rate or value.
	UserPqTcr float64 `json:"user_pq_tcr" bigquery:"user_pq_tcr"`
	// UserSqTcr is the second quartile credit card transaction rate or value.
	UserSqTcr float64 `json:"user_sq_tcr" bigquery:"user_sq_tcr"`
	// UserTqTcr is the third quartile credit card transaction rate or value.
	UserTqTcr float64 `json:"user_tq_tcr" bigquery:"user_tq_tcr"`
	// UserMxTcr is the maximum credit card transaction rate or value.
	UserMxTcr float64 `json:"user_mx_tcr" bigquery:"user_mx_tcr"`
	// UserRiskScore is the optional calculated credit risk score.
	UserRiskScore *float64 `json:"user_risk_score" bigquery:"user_risk_score"`
	// UserFlAtr indicates whether the client has overdue payments (0 or 1).
	UserFlAtr *int64 `json:"user_fl_atr" bigquery:"user_fl_atr"`
	// UserVlAtr is the overdue or delinquent payment amount.
	UserVlAtr float64 `json:"user_vl_atr" bigquery:"user_vl_atr"`
}

// Validate checks that required fields, time values, and flag constraints are satisfied.
func (c *ClientStatus) Validate() error {
	_, err := storeid.Parse(c.StoreId)
	return tabledataz.FirstError(
		tabledataz.Required("id", c.ID),
		tabledataz.RequiredTime("created_at", c.CreatedAt),
		err,
		tabledataz.Str("user_id", c.UserId, 255),
		tabledataz.Str("user_cd", c.UserCd, 255),
		tabledataz.Str("user_sg_gen", c.UserSgGen, 10),
		tabledataz.Str("user_tp_ren", c.UserTpRen, 2),
		tabledataz.OneOf("user_tp_ren", c.UserTpRen, "pf", "pj"),
		tabledataz.Flag("user_fl_con", c.UserFlCon),
		tabledataz.Str("user_cd_suf", c.UserCdSuf, 3),
		tabledataz.Str("user_cd_mun", c.UserCdMun, 255),
		tabledataz.NullMaxLen("user_pr_cep", c.UserPrCep, 9),
		tabledataz.Flag("user_fl_cco", c.UserFlCco),
		tabledataz.Str("user_cd_seg", c.UserCdSeg, 255),
		tabledataz.Flag("user_fl_car", c.UserFlCar),
		tabledataz.NullMaxLen("user_pc_cut", c.UserPcCut, 255),
		tabledataz.NullFlag("user_fl_atr", c.UserFlAtr),
	)
}

// GetCreatedAt returns the client status snapshot creation timestamp.
func (c *ClientStatus) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

// Table returns the lake table name ("targeting-finance-client-status").
func (c *ClientStatus) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-status")
}

// SetDataset sets the dataset field for the client status record.
func (c *ClientStatus) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

// SetIngestedAt sets the ingestion timestamp string for the client status record.
func (c *ClientStatus) SetIngestedAt(p string) {
	c.IngestedAt = p
}
