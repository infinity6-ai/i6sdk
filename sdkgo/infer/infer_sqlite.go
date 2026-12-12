package infer

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
)

// ResolveSqliteUrl resolves the presigned download URL for the model's sqlite.bin file.
func (c *Client) ResolveSqliteUrl(ctx context.Context, opts QueryOptions) (string, error) {
	if opts.SqliteUrl != "" {
		return opts.SqliteUrl, nil
	}

	if opts.Dataset == "" {
		return "", fmt.Errorf("infer: dataset is required to resolve sqlite url")
	}
	if opts.ModelName == "" {
		return "", fmt.Errorf("infer: model_name is required to resolve sqlite url")
	}

	if c.apis == nil {
		return "", fmt.Errorf("infer: cannot resolve model sqlite url: apis client not wired")
	}

	var ds lakedsz.Dataset
	if err := checked.Set(&ds, opts.Dataset); err != nil {
		return "", fmt.Errorf("infer: invalid dataset %q: %w", opts.Dataset, err)
	}

	modelVer := ""
	if opts.Partitions != nil {
		modelVer = opts.Partitions["version"]
	}

	api := &dszapimodelget.Api{
		Req: &dszapimodelget.Req{
			Params: &dszapimodelget.ReqParams{
				Dataset:   ds,
				ModelName: opts.ModelName,
			},
			Payload: &dszapimodelget.ReqPayload{
				ModelVersion:    modelVer,
				ModelPartitions: opts.Partitions,
			},
		},
	}

	status, err := c.apis.Dataset().ModelGet(ctx, api)
	if err != nil || status < 200 || status >= 300 || api.Resp == nil || api.Resp.Payload == nil {
		return "", fmt.Errorf("infer: failed to get model metadata for %s (status %d): %w", opts.ModelName, status, err)
	}

	for _, file := range api.Resp.Payload.Urls {
		if file.Name == "sqlite.bin" && file.Url != "" {
			return file.Url, nil
		}
	}

	return "", fmt.Errorf("infer: model %s has no sqlite.bin file available in metadata", opts.ModelName)
}

// Update preloads or revalidates the model SQLite bundle in the local cache.
func (c *Client) Update(ctx context.Context, opts QueryOptions) (string, error) {
	if opts.ModelName == "" {
		return "", fmt.Errorf("infer: model_name is required")
	}

	pkey := dash.PartitionsKey(opts.Partitions)
	cacheName := fmt.Sprintf("infer-%s-%s-sqlite", opts.ModelName, pkey)

	sqliteUrl, err := c.ResolveSqliteUrl(ctx, opts)
	if err != nil {
		return "", err
	}

	return c.downloader.Update(ctx, cacheName, sqliteUrl, 300.0)
}
