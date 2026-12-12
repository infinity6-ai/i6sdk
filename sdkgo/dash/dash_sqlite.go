package dash

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/fsz/fsz/fszsignmethod"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisignedurl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbpathz"
)

// ResolveSqliteUrl resolves the presigned download URL for the dash SQLite database bundle.
func (c *Client) ResolveSqliteUrl(ctx context.Context, opts QueryOptions) (string, error) {
	if opts.SqliteUrl != "" {
		return opts.SqliteUrl, nil
	}

	if opts.Dataset == "" {
		return "", fmt.Errorf("dash: dataset is required to resolve sqlite url")
	}

	table := opts.Table
	if table == "" {
		return "", fmt.Errorf("dash: table is required to resolve sqlite url")
	}

	partStr := PartitionPath(opts.Partitions)
	var pathStr string
	if partStr != "" {
		pathStr = fmt.Sprintf("i6tb://%s/%s/sqlite.bin", table, partStr)
	} else {
		pathStr = fmt.Sprintf("i6tb://%s/sqlite.bin", table)
	}

	if c.apis == nil {
		return "", fmt.Errorf("dash: cannot resolve signed url: apis client not wired")
	}

	signApi := &dszapisignedurl.Api{
		Req: &dszapisignedurl.Req{
			Params: &dszapisignedurl.ReqParams{
				Dataset: lakedsz.MustParse(opts.Dataset),
			},
			Payload: &dszapisignedurl.ReqPayload{
				Paths: []*dszapisignedurl.Path{
					{
						Method: fszsignmethod.SignMethodGet,
						Path:   laketbpathz.MustParse(pathStr),
					},
				},
			},
		},
	}

	status, err := c.apis.Dataset().SignedUrlCreate(ctx, signApi)
	if err != nil || status < 200 || status >= 300 || signApi.Resp == nil || signApi.Resp.Payload == nil || len(signApi.Resp.Payload.Urls) == 0 {
		return "", fmt.Errorf("dash: failed to resolve signed url for %s (status %d): %w", pathStr, status, err)
	}

	firstUrl := signApi.Resp.Payload.Urls[0].Url
	if strings.TrimSpace(firstUrl) == "" {
		return "", fmt.Errorf("dash: received empty signed url for %s", pathStr)
	}

	return firstUrl, nil
}
