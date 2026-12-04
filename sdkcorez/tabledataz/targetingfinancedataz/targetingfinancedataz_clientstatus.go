//go:generate go run -C ../../../mold . schemagen
package targetingfinancedataz

import (
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

type ClientStatus struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                                string    `json:"id" bigquery:"id"`
	Dataset                           *string   `json:"dataset" bigquery:"dataset"`
	StoreId                           string    `json:"store_id" bigquery:"store_id"`
	IngestedAt                        string    `json:"ingested_at" bigquery:"ingested_at"`
	CreatedAt                         time.Time `json:"created_at" bigquery:"created_at"`
	UserId                            string    `json:"user_id" bigquery:"user_id"`
	UserCd                            string    `json:"user_cd" bigquery:"user_cd"`
	UserVlSal                         float64   `json:"user_vl_sal" bigquery:"user_vl_sal"`
	UserMnSal                         float64   `json:"user_mn_sal" bigquery:"user_mn_sal"`
	UserMxSal                         float64   `json:"user_mx_sal" bigquery:"user_mx_sal"`
	UserSmRmm                         float64   `json:"user_sm_rmm" bigquery:"user_sm_rmm"`
	UserMdRmm                         float64   `json:"user_md_rmm" bigquery:"user_md_rmm"`
	UserMnRmm                         float64   `json:"user_mn_rmm" bigquery:"user_mn_rmm"`
	UserVlIrf                         float64   `json:"user_vl_irf" bigquery:"user_vl_irf"`
	UserVlEmp                         float64   `json:"user_vl_emp" bigquery:"user_vl_emp"`
	UserVlEpg                         *float64  `json:"user_vl_epg" bigquery:"user_vl_epg"`
	UserNrDep                         int64     `json:"user_nr_dep" bigquery:"user_nr_dep"`
	UserNrCad                         *int64    `json:"user_nr_cad" bigquery:"user_nr_cad"`
	UserVlCad                         *float64  `json:"user_vl_cad" bigquery:"user_vl_cad"`
	UserSgGen                         string    `json:"user_sg_gen" bigquery:"user_sg_gen"`
	UserTpRen                         string    `json:"user_tp_ren" bigquery:"user_tp_ren"`
	UserFlCon                         int64     `json:"user_fl_con" bigquery:"user_fl_con"`
	UserCdSuf                         string    `json:"user_cd_suf" bigquery:"user_cd_suf"`
	UserCdMun                         string    `json:"user_cd_mun" bigquery:"user_cd_mun"`
	UserPrCep                         *string   `json:"user_pr_cep" bigquery:"user_pr_cep"`
	UserFlCco                         int64     `json:"user_fl_cco" bigquery:"user_fl_cco"`
	UserCdSeg                         string    `json:"user_cd_seg" bigquery:"user_cd_seg"`
	UserDsAcopen                      int64     `json:"user_ds_acopen" bigquery:"user_ds_acopen"`
	UserVlLim                         float64   `json:"user_vl_lim" bigquery:"user_vl_lim"`
	UserVlCon                         float64   `json:"user_vl_con" bigquery:"user_vl_con"`
	UserFlCar                         int64     `json:"user_fl_car" bigquery:"user_fl_car"`
	UserVlCar                         float64   `json:"user_vl_car" bigquery:"user_vl_car"`
	UserVlCut                         float64   `json:"user_vl_cut" bigquery:"user_vl_cut"`
	UserPcCut                         *string   `json:"user_pc_cut" bigquery:"user_pc_cut"`
	UserMdTcr                         float64   `json:"user_md_tcr" bigquery:"user_md_tcr"`
	UserPqTcr                         float64   `json:"user_pq_tcr" bigquery:"user_pq_tcr"`
	UserSqTcr                         float64   `json:"user_sq_tcr" bigquery:"user_sq_tcr"`
	UserTqTcr                         float64   `json:"user_tq_tcr" bigquery:"user_tq_tcr"`
	UserMxTcr                         float64   `json:"user_mx_tcr" bigquery:"user_mx_tcr"`
	UserRiskScore                     *float64  `json:"user_risk_score" bigquery:"user_risk_score"`
	UserFlAtr                         *int64    `json:"user_fl_atr" bigquery:"user_fl_atr"`
	UserVlAtr                         float64   `json:"user_vl_atr" bigquery:"user_vl_atr"`
}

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

func (c *ClientStatus) GetCreatedAt() *time.Time {
	return &c.CreatedAt
}

func (c *ClientStatus) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-client-status")
}

func (c *ClientStatus) SetDataset(ds lakedsz.Dataset) {
	c.Dataset = tabledataz.NewBqNullString(ds.Get())
}

func (c *ClientStatus) SetIngestedAt(p string) {
	c.IngestedAt = p
}
