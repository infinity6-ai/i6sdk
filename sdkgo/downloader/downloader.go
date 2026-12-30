package downloader

import (
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/fsz/fsz"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
)

// Downloader manages downloading remote assets into the versioned Fs store with ETag caching.
type Downloader struct {
	fs     *Fs
	client *httpzclient.Client
	mu     sync.Mutex
}

// NewDownloader creates a new Downloader using the provided Fs store (or default if nil) and custom httpzclient Client (or default if nil).
func NewDownloader(fs *Fs, client *httpzclient.Client) (*Downloader, error) {
	if fs == nil {
		var err error
		fs, err = NewFs(nil)
		if err != nil {
			return nil, err
		}
	}
	if client == nil {
		client = httpzclient.New(context.Background(), httpzclient.Options{})
	}
	return &Downloader{
		fs:     fs,
		client: client,
	}, nil
}

// Fs returns the underlying versioned Fs store.
func (d *Downloader) Fs() *Fs {
	return d.fs
}

// Client returns the underlying httpzclient instance.
func (d *Downloader) Client() *httpzclient.Client {
	return d.client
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
// If beforeRelease callback is provided, it is executed on the downloaded file before releasing the version.
// Optional headers are applied to the outgoing HTTP request.
func (d *Downloader) Update(
	ctx context.Context,
	name string,
	rawUrl string,
	minPreloadTime float64,
	beforeRelease BeforeReleaseFunc,
	headers ...map[string]string,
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

	var customHeaders map[string]string
	if len(headers) > 0 && headers[0] != nil {
		customHeaders = headers[0]
	}

	return d.fetchAndUpdate(ctx, name, rawUrl, current, beforeRelease, customHeaders)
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
	beforeRelease BeforeReleaseFunc,
	headers map[string]string,
) (string, error) {
	req := httpzrequest.New(http.MethodGet, rawUrl)
	req.Headers.Set("User-Agent", "i6sdk-gov2/0.0.57")
	for k, v := range headers {
		req.Headers.Set(k, v)
	}
	if current != nil && current.Etag != "" {
		req.Headers.Set("If-None-Match", current.Etag)
	}

	resp, err := d.client.Do(ctx, req)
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

	respEtag := resp.Headers.Get("ETag")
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

	if err := fsz.Move(ctx, tmpUrl, targetUrl); err != nil {
		_ = d.fs.Discard(ctx, name, newRef.Version)
		return "", fmt.Errorf("failed to atomically move %s to %s: %w", tmpUrl, targetUrl, err)
	}

	if _, err := d.fs.Release(ctx, name, newRef.Version, beforeRelease); err != nil {
		_ = d.fs.Discard(ctx, name, newRef.Version)
		return "", fmt.Errorf("failed to release version %s for %s: %w", newRef.Version, name, err)
	}

	return d.fs.Resolve(ctx, name), nil
}
