package downloader

import (
	"context"
	"database/sql"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/fsz/fsz/fszsignmethod"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisignedurl"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbpathz"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	_ "modernc.org/sqlite"
)

const sqliteHeader = "SQLite format 3\x00"

// BootstrapSqlite is a BeforeReleaseFunc that executes the 'bootstrap' named query if present in an SQLite bundle.
func BootstrapSqlite(ctx context.Context, p *pathz.Path) error {
	if p == nil {
		return nil
	}
	filePath := filepath.Clean(p.String())
	f, err := os.Open(filePath)
	if err != nil {
		return nil
	}
	var header [16]byte
	n, _ := io.ReadFull(f, header[:])
	_ = f.Close()
	if n < 16 || string(header[:]) != sqliteHeader {
		return nil
	}

	db, err := sql.Open("sqlite", filePath)
	if err != nil {
		return fmt.Errorf("failed to open sqlite for bootstrap: %w", err)
	}
	defer db.Close()

	var bootstrapQuery string
	err = db.QueryRowContext(ctx, "SELECT query FROM namedqueries WHERE name = 'bootstrap'").Scan(&bootstrapQuery)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil
		}
		// If namedqueries table doesn't exist, skip gracefully
		return nil
	}

	bootstrapQuery = strings.TrimSpace(bootstrapQuery)
	if bootstrapQuery == "" {
		return nil
	}

	for _, stmt := range strings.Split(bootstrapQuery, ";") {
		stmt = strings.TrimSpace(stmt)
		if stmt == "" {
			continue
		}
		if _, err := db.ExecContext(ctx, stmt); err != nil {
			return fmt.Errorf("failed to execute bootstrap statement %q: %w", stmt, err)
		}
	}

	return nil
}

// DashDBProvider returns a dash.DBProviderFunc that downloads and caches SQLite bundles for analytical queries.
func DashDBProvider(apis *sdkspecz.SdkApis, d *Downloader) dash.DBProvider {
	return dash.DBProviderFunc(func(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
		pkey := dash.PartitionsKey(partitions)
		cacheName := fmt.Sprintf("%s-%s-%s-sqlite", dataset, table, pkey)

		if cachedPath, ok := d.GetFresh(ctx, cacheName, 300.0); ok {
			return sql.Open("sqlite", cachedPath)
		}

		partStr := dash.PartitionPath(partitions)
		var pathStr string
		if partStr != "" {
			pathStr = fmt.Sprintf("i6tb://%s/%s/sqlite.bin", table, partStr)
		} else {
			pathStr = fmt.Sprintf("i6tb://%s/sqlite.bin", table)
		}

		signApi := &dszapisignedurl.Api{
			Req: &dszapisignedurl.Req{
				Params: &dszapisignedurl.ReqParams{
					Dataset: lakedsz.MustParse(dataset),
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

		signCtx := sdkspecz.WithDataset(ctx, dataset)
		status, err := apis.Dataset().SignedUrlCreate(signCtx, signApi)
		if err != nil || status < 200 || status >= 300 || signApi.Resp == nil || signApi.Resp.Payload == nil || len(signApi.Resp.Payload.Urls) == 0 {
			return nil, fmt.Errorf("downloader: failed to resolve signed url for table %s (status %d): %w", table, status, err)
		}

		sqliteUrl := signApi.Resp.Payload.Urls[0].Url

		sqlitePath, err := d.Update(ctx, cacheName, sqliteUrl, 300.0, BootstrapSqlite)
		if err != nil {
			return nil, fmt.Errorf("downloader: failed to download/update sqlite bundle: %w", err)
		}

		return sql.Open("sqlite", sqlitePath)
	})
}

// InferDBProvider returns an infer.DBProviderFunc that downloads and caches SQLite bundles for ML models.
func InferDBProvider(apis *sdkspecz.SdkApis, d *Downloader) infer.DBProvider {
	return infer.DBProviderFunc(func(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error) {
		pkey := dash.PartitionsKey(partitions)
		cacheName := fmt.Sprintf("%s-%s-%s-sqlite", dataset, modelId, pkey)

		if cachedPath, ok := d.GetFresh(ctx, cacheName, 300.0); ok {
			return sql.Open("sqlite", cachedPath)
		}

		modelVer := ""
		if partitions != nil {
			modelVer = partitions["version"]
		}

		api := &dszapimodelget.Api{
			Req: &dszapimodelget.Req{
				Params: &dszapimodelget.ReqParams{
					Dataset:   lakedsz.MustParse(dataset),
					ModelName: modelId,
				},
				Payload: &dszapimodelget.ReqPayload{
					ModelVersion:    modelVer,
					ModelPartitions: partitions,
				},
			},
		}

		signCtx := sdkspecz.WithDataset(ctx, dataset)
		status, err := apis.Dataset().ModelGet(signCtx, api)
		if err != nil || status < 200 || status >= 300 || api.Resp == nil || api.Resp.Payload == nil {
			return nil, fmt.Errorf("downloader: failed to resolve model %s (status %d): %w", modelId, status, err)
		}

		var sqliteUrl string
		for _, file := range api.Resp.Payload.Urls {
			if file.Name == "sqlite.bin" && file.Url != "" {
				sqliteUrl = file.Url
				break
			}
		}
		if sqliteUrl == "" {
			return nil, fmt.Errorf("downloader: model %s has no sqlite.bin file available in metadata", modelId)
		}

		sqlitePath, err := d.Update(ctx, cacheName, sqliteUrl, 300.0, BootstrapSqlite)
		if err != nil {
			return nil, fmt.Errorf("downloader: failed to download/update model sqlite bundle: %w", err)
		}

		return sql.Open("sqlite", sqlitePath)
	})
}
