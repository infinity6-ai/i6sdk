package ingest

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
)

// SignedUrlResult represents the response of an upload URL request.
type SignedUrlResult struct {
	IngestId string   `json:"ingest_id"`
	Url      string   `json:"url"`
	Urls     []string `json:"urls"`
}

// GetUrl requests signed upload PUT URLs from the ingestion service.
func (c *Client) GetUrl(
	ctx context.Context,
	dataset string,
	table string,
	partitions map[string]string,
	amount int,
	format Format,
) (*SignedUrlResult, error) {
	if dataset == "" {
		return nil, fmt.Errorf("ingest: dataset is required")
	}
	if table == "" {
		return nil, fmt.Errorf("ingest: table is required")
	}
	if amount <= 0 {
		amount = 1
	}

	format.Check()

	// Server will never receive Jsonl without gzip, so we always pass JsonlGzip
	resolvedFormat := FormatJsonlGzip

	if c.apis == nil {
		return nil, fmt.Errorf("ingest: apis client not wired")
	}

	var ds lakedsz.Dataset
	if err := checked.Set(&ds, dataset); err != nil {
		return nil, fmt.Errorf("ingest: invalid dataset %q: %w", dataset, err)
	}

	var tb laketbnamez.TableName
	if err := checked.Set(&tb, table); err != nil {
		return nil, fmt.Errorf("ingest: invalid table %q: %w", table, err)
	}

	api := &ingestzapigeturl.Api{
		Req: &ingestzapigeturl.Req{
			Params: &ingestzapigeturl.ReqParams{
				Dataset: ds,
			},
			Payload: &ingestzapigeturl.ReqPayload{
				Table:      tb,
				Partitions: partitions,
				Amount:     amount,
				Format:     string(resolvedFormat),
			},
		},
	}

	status, err := c.apis.Ingest().UrlGet(ctx, api)
	if err != nil || status < 200 || status >= 300 || api.Resp == nil || api.Resp.Payload == nil {
		return nil, fmt.Errorf("ingest: failed to get upload URLs (status %d): %w", status, err)
	}

	p := api.Resp.Payload
	firstUrl := ""
	if len(p.Uploads) > 0 {
		firstUrl = p.Uploads[0]
	}

	return &SignedUrlResult{
		IngestId: string(p.IngestId),
		Url:      firstUrl,
		Urls:     p.Uploads,
	}, nil
}
