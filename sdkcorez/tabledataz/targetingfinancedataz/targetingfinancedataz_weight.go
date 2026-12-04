//go:generate go run -C ../../../mold . schemagen
package targetingfinancedataz

import (
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
)

type Weight struct {
	tabledataz.UnimplementedTableData `json:"-"`
	ID                                string   `json:"id" bigquery:"id"`
	Dataset                           *string  `json:"dataset" bigquery:"dataset"`
	StoreId                           string   `json:"store_id" bigquery:"store_id"`
	IngestedAt                        string   `json:"ingested_at" bigquery:"ingested_at"`
	Weight                            float64  `json:"weight" bigquery:"weight"`
}

func (w *Weight) Validate() error {
	_, err := storeid.Parse(w.StoreId)
	return tabledataz.FirstError(tabledataz.Required("id", w.ID), err)
}

func (w *Weight) GetCreatedAt() *time.Time {
	return nil
}

func (w *Weight) Table() laketbnamez.TableName {
	return laketbnamez.MustParse("targeting-finance-weights")
}

func (w *Weight) SetDataset(ds lakedsz.Dataset) {
	w.Dataset = tabledataz.NewBqNullString(ds.Get())
}

func (w *Weight) SetIngestedAt(p string) {
	w.IngestedAt = p
}
