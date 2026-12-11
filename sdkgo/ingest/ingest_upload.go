package ingest

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
)

func (c *Client) executeUpload(ctx context.Context, f *ingestzupload.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("ingest: upload input is required")
	}

	var streams []StreamItem
	if f.Req.Input.File != "" {
		st, err := FromFile(f.Req.Input.File)
		if err != nil {
			return 400, err
		}
		streams = append(streams, st)
	} else if len(f.Req.Input.Records) > 0 {
		var buf bytes.Buffer
		for _, rec := range f.Req.Input.Records {
			line, err := json.Marshal(rec)
			if err != nil {
				return 400, err
			}
			buf.Write(line)
			buf.WriteByte('\n')
		}
		streams = append(streams, FromBytes(buf.Bytes()))
	}

	var partitions map[string]string
	if f.Req.Partitions != nil {
		partitions = f.Req.Partitions.Partitions
	}

	res, err := c.Upload(ctx, UploadOptions{
		Dataset:    f.Req.Input.Dataset.Get(),
		Table:      f.Req.Input.Table.Get(),
		Partitions: partitions,
		Format:     FormatJsonl,
		Streams:    streams,
	})
	if err != nil {
		return 500, err
	}

	f.Resp = &ingestzupload.Resp{
		Output: &ingestzupload.RespOutput{
			BatchId:      res.IngestId,
			RecordsCount: res.Count,
			Status:       "ok",
		},
	}
	return 200, nil
}
