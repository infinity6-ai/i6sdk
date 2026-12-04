//go:generate go run -C ../../../mold . schemagen
package ingestzupload

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Target table name.
	Table laketbnamez.TableName `json:"table"`
	// Path to data file to stream into the lake.
	File string `json:"file,omitempty"`
	// In-memory data records.
	Records []any `json:"records,omitempty"`
}

type ReqPartitions struct {
	// Partition values for the ingested data batch.
	Partitions map[string]string `json:"partitions,omitempty"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
	// Lake ingestion batch identifier.
	BatchId string `json:"batch_id"`
	// Total records uploaded.
	RecordsCount int `json:"records_count"`
	// Ingestion batch status.
	Status string `json:"status"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Ingest Upload
// Streams records or NDJSON files into the platform data lake.
type Func struct {
	sdkfuncz.UnimplementedFunc `json:"-"`
	Req                        *Req  `json:"req,omitempty"`
	Resp                       *Resp `json:"resp,omitempty"`
}

func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:       "ingest-upload",
		Version:  "v1",
		Typ:      sdkfuncz.TypClientIngest,
		EventApi: "ingestz-event-relevance-fashion-event",
	}
}

type IngestUploadId struct{}

func (IngestUploadId) IngestUpload(ctx context.Context, fn *Func) (int, error) {
	panic("IngestUpload not implemented: run 'go generate ./...'")
}
