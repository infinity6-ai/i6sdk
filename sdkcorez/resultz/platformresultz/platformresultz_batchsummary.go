// Package platformresultz provides platform-level data lake result models.
package platformresultz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/fsz/fszjson"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbpathz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
)

// BatchSummaryReq represents query parameters for retrieving the last batch ingestion summary.
type BatchSummaryReq struct {
	// Table is the target lake table name.
	Table laketbnamez.TableName `json:"table"`
	// StoreId is the store identifier.
	StoreId storeid.StoreId `json:"store_id"`
}

// BatchSummaryData contains row counts, ingestion metadata, and column-level summaries for a loaded batch.
type BatchSummaryData struct {
	// StoreId is the store identifier.
	StoreId string `json:"store_id" bigquery:"store_id"`
	// RowCount is the number of rows ingested in the batch.
	RowCount int `json:"row_count,string" bigquery:"row_count"`
	// IngestedAt is the batch ingestion timestamp.
	IngestedAt string `json:"ingested_at" bigquery:"ingested_at"`
	// ColumnSummaries contains distinct and null statistics per column.
	ColumnSummaries []*ColumnSummary `json:"column_summaries" bigquery:"column_summaries"`
}

// ColumnSummary contains distinct count and null count metrics for a single table column.
type ColumnSummary struct {
	// ColumnName is the name of the column.
	ColumnName string `json:"column_name" bigquery:"column_name"`
	// DistinctCount is the count of distinct values in the column.
	DistinctCount int `json:"distinct_count,string" bigquery:"distinct_count"`
	// NullCount is the count of null values in the column.
	NullCount int `json:"null_count,string" bigquery:"null_count"`
}

// BatchSummary wraps the request parameters and response data for a batch summary result.
type BatchSummary struct {
	// Req holds the query parameters.
	Req *BatchSummaryReq `json:"req"`
	// Resp holds the summary response data.
	Resp *BatchSummaryData `json:"resp"`
}

// Download fetches and deserializes the batch summary result from the provided URL.
func (c *BatchSummary) Download(ctx context.Context, u *urlz.Url) bool {
	found, _, err := fszjson.Download(ctx, func(item *BatchSummaryData) (bool, error) {
		c.Resp = item
		return false, nil
	}, fszjson.DownloadOptions{Url: u, Gzip: true})
	errorz.Check(err)
	return found
}

// ResultName returns the canonical result identifier "last-batch-summary".
func (c *BatchSummary) ResultName() string {
	return "last-batch-summary"
}

// QuerySchema returns the query parameters schema for the batch summary.
func (c *BatchSummary) QuerySchema() *schemaz.Schema {
	return &schemaz.Schema{
		Object: func(read bool) map[string]*schemaz.Schema {
			if read && c.Req == nil {
				return nil
			}
			if c.Req == nil {
				c.Req = &BatchSummaryReq{}
			}

			return map[string]*schemaz.Schema{
				"store_id": {
					Desc:     &schemaz.Desc{Summary: "Store ID to query."},
					UrlValue: schemaz.ParseStrGet(&c.Req.StoreId, storeid.MustParse),
				},
				"table": {
					Desc:     &schemaz.Desc{Summary: "Table of the batch in question."},
					UrlValue: schemaz.ParseStrGet(&c.Req.Table, laketbnamez.MustParse),
				},
			}
		},
	}
}

// Path returns the data lake storage path where the batch summary file is stored.
func (c *BatchSummary) Path() laketbpathz.Path {
	return laketbpathz.MustParse(fmt.Sprintf("i6tb://results.%s-last-batch/store_id=%s/part.json.gz", c.Req.Table, c.Req.StoreId))
}

// Schema returns the data schema for the batch summary response.
func (c *BatchSummary) Schema() *schemaz.Schema {
	return &schemaz.Schema{
		Desc: &schemaz.Desc{Summary: "Summary of the batch data loaded into the store datalake."},
		Object: func(read bool) map[string]*schemaz.Schema {
			if read && c.Resp == nil {
				return nil
			}
			if c.Resp == nil {
				c.Resp = &BatchSummaryData{}
			}

			return map[string]*schemaz.Schema{
				"store_id": {
					Desc:  &schemaz.Desc{Summary: "Store identifier."},
					Field: func() any { return &c.Resp.StoreId },
				},
				"ingested_at": {
					Desc:  &schemaz.Desc{Summary: "Batch ingestion date."},
					Field: func() any { return &c.Resp.IngestedAt },
				},
				"row_count": {
					Desc:  &schemaz.Desc{Summary: "Number of rows in the batch."},
					Field: func() any { return &c.Resp.RowCount },
				},
				"column_summaries": {
					Desc: &schemaz.Desc{Summary: "Summaries of distinct and null counts per column."},
					Array: schemaz.NewArray(schemaz.ArrayOptions[[]*ColumnSummary, *ColumnSummary]{
						Slice:      func() *[]*ColumnSummary { return &c.Resp.ColumnSummaries },
						NewElement: func(idx int) *ColumnSummary { return &ColumnSummary{} },
						Get: func(idx int, element **ColumnSummary) *schemaz.Schema {
							return &schemaz.Schema{
								Object: func(_ bool) map[string]*schemaz.Schema {
									return map[string]*schemaz.Schema{
										"column_name": {
											Desc:  &schemaz.Desc{Summary: "Name of the column."},
											Field: func() any { return &(*element).ColumnName },
										},
										"distinct_count": {
											Desc:  &schemaz.Desc{Summary: "Number of distinct values in the column."},
											Field: func() any { return &(*element).DistinctCount },
										},
										"null_count": {
											Desc:  &schemaz.Desc{Summary: "Number of null values in the column."},
											Field: func() any { return &(*element).NullCount },
										},
									}
								},
							}
						},
					}),
				},
			}
		},
	}

}
