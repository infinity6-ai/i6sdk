package downloader

import (
	"context"
	"database/sql"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/fsz/fsz"
	_ "modernc.org/sqlite"
)

const sqliteHeader = "SQLite format 3\x00"

// Downloader manages downloading remote assets into the versioned Fs store with ETag caching.
type Downloader struct {
	fs         *Fs
	httpClient *http.Client
	mu         sync.Mutex
}

// NewDownloader creates a new Downloader using the provided Fs store (or default if nil) and custom HTTP client (or default if nil).
func NewDownloader(fs *Fs, httpClient *http.Client) (*Downloader, error) {
	if fs == nil {
		var err error
		fs, err = NewFs(nil)
		if err != nil {
			return nil, err
		}
	}
	client := httpClient
	if client == nil {
		client = http.DefaultClient
	}
	return &Downloader{
		fs:         fs,
		httpClient: client,
	}, nil
}

// Fs returns the underlying versioned Fs store.
func (d *Downloader) Fs() *Fs {
	return d.fs
}

// Wipe clears all cached files from the underlying Fs store.
func (d *Downloader) Wipe(ctx context.Context) error {
	d.mu.Lock()
	defer d.mu.Unlock()

	if d.fs == nil {
		return nil
	}
	return d.fs.Wipe(ctx)
}

// Update downloads or revalidates a file by name, returning the local blob.bin path.
func (d *Downloader) Update(
	ctx context.Context,
	name string,
	rawUrl string,
	minPreloadTime float64,
) (string, error) {
	d.mu.Lock()
	defer d.mu.Unlock()

	current, err := d.fs.Get(ctx, name)
	if err != nil {
		return "", fmt.Errorf("failed to get cached version for %s: %w", name, err)
	}

	// Check if cached version is within preload TTL
	if minPreloadTime > 0 && current != nil && current.CheckedAt != "" {
		if t, err := time.Parse(time.RFC3339, current.CheckedAt); err == nil {
			if time.Since(t).Seconds() < minPreloadTime {
				return d.fs.Resolve(ctx, name), nil
			}
		}
	}

	return d.fetchAndUpdate(ctx, name, rawUrl, current)
}

// GetFresh returns the local cached file path if the asset exists and was checked within minPreloadTime seconds.
func (d *Downloader) GetFresh(ctx context.Context, name string, minPreloadTime float64) (string, bool) {
	d.mu.Lock()
	defer d.mu.Unlock()

	current, err := d.fs.Get(ctx, name)
	if err != nil || current == nil || current.CheckedAt == "" {
		return "", false
	}

	if minPreloadTime > 0 {
		if t, err := time.Parse(time.RFC3339, current.CheckedAt); err == nil {
			if time.Since(t).Seconds() < minPreloadTime {
				p := d.fs.Resolve(ctx, name)
				return p, true
			}
		}
	}
	return "", false
}

func (d *Downloader) fetchAndUpdate(
	ctx context.Context,
	name string,
	rawUrl string,
	current *FileRef,
) (string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawUrl, nil)
	if err != nil {
		if current != nil {
			return d.fs.Resolve(ctx, name), nil
		}
		return "", fmt.Errorf("failed to create http request for %s: %w", rawUrl, err)
	}

	req.Header.Set("User-Agent", "i6sdk-gov2/0.0.57")
	if current != nil && current.Etag != "" {
		req.Header.Set("If-None-Match", current.Etag)
	}

	resp, err := d.httpClient.Do(req)
	if err != nil {
		if current != nil {
			return d.fs.Resolve(ctx, name), nil
		}
		return "", fmt.Errorf("download failed for %s (%s): %w", name, rawUrl, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotModified && current != nil {
		_ = d.fs.Touch(ctx, name)
		return d.fs.Resolve(ctx, name), nil
	}

	if resp.StatusCode != http.StatusOK {
		if current != nil {
			return d.fs.Resolve(ctx, name), nil
		}
		return "", fmt.Errorf("download failed for %s (%s): HTTP %d", name, rawUrl, resp.StatusCode)
	}

	respEtag := resp.Header.Get("ETag")
	newRef, err := d.fs.Create(ctx, name, respEtag)
	if err != nil {
		return "", fmt.Errorf("failed to create version for %s: %w", name, err)
	}

	targetUrl := d.fs.ResolveVersionUrl(ctx, name, newRef.Version)
	tmpUrl, err := urlz.Parse(targetUrl.String() + ".tmp")
	if err != nil {
		_ = d.fs.Discard(ctx, name, newRef.Version)
		return "", fmt.Errorf("failed to create tmp url for %s: %w", targetUrl, err)
	}

	if err := fsz.Upload(ctx, tmpUrl, nil, resp.Body); err != nil {
		_ = d.fs.Discard(ctx, name, newRef.Version)
		return "", fmt.Errorf("failed to upload stream to %s: %w", tmpUrl, err)
	}

	if err := bootstrapSqlite(ctx, tmpUrl); err != nil {
		_ = d.fs.Discard(ctx, name, newRef.Version)
		return "", fmt.Errorf("failed to bootstrap sqlite bundle for %s: %w", name, err)
	}

	if err := fsz.Move(ctx, tmpUrl, targetUrl); err != nil {
		_ = d.fs.Discard(ctx, name, newRef.Version)
		return "", fmt.Errorf("failed to atomically move %s to %s: %w", tmpUrl, targetUrl, err)
	}

	if _, err := d.fs.Release(ctx, name, newRef.Version); err != nil {
		return "", fmt.Errorf("failed to release version %s for %s: %w", newRef.Version, name, err)
	}

	return d.fs.Resolve(ctx, name), nil
}

func bootstrapSqlite(ctx context.Context, u *urlz.Url) error {
	if u == nil || u.Scheme != "file" || u.Path == nil {
		return nil
	}
	filePath := filepath.Clean(u.Path.String())
	return bootstrapSqliteFile(ctx, filePath)
}

func bootstrapSqliteFile(ctx context.Context, filePath string) error {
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
		return fmt.Errorf("downloader: failed to open sqlite for bootstrap: %w", err)
	}
	defer db.Close()

	var bootstrapQuery string
	err = db.QueryRowContext(ctx, "SELECT query FROM namedqueries WHERE name = 'bootstrap'").Scan(&bootstrapQuery)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil
		}
		// If namedqueries table doesn't exist or query fails, skip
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
			return fmt.Errorf("downloader: failed to execute bootstrap statement %q: %w", stmt, err)
		}
	}

	return nil
}
