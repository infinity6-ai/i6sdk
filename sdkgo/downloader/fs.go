package downloader

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/fsz/fsz"
)

// FileRef represents a reference to a specific version of a stored asset.
type FileRef struct {
	Name      string `json:"name"`
	Version   string `json:"version"`
	Etag      string `json:"etag"`
	CheckedAt string `json:"checked_at,omitempty"`
}

// BeforeReleaseFunc is a callback executed on a freshly stored file before it is released.
// If it returns an error, the release is aborted and the version is not published.
type BeforeReleaseFunc func(ctx context.Context, path *pathz.Path) error

// Fs manages a versioned cache rooted at a gox/fsz URL.
// Layout under baseUrl:
//
//	<baseUrl>/<safe_name>/
//	├── version.txt          (current released version)
//	├── checkedat.txt        (timestamp of last remote check)
//	└── v<version>/
//	    ├── etag.txt         (remote content ETag)
//	    └── blob.bin         (binary asset content)
type Fs struct {
	baseUrl *urlz.Url
	mu      sync.RWMutex
}

// DefaultBaseUrl returns the default cache root URL: file://$HOME/.cache/i6/sdkgo/fs.
func DefaultBaseUrl() (*urlz.Url, error) {
	homeDir, err := os.UserHomeDir()
	if err != nil {
		homeDir = os.TempDir()
	}
	p := filepath.Join(homeDir, ".cache", "i6", "sdkgo", "fs")
	u, err := urlz.Parse("file://" + filepath.Clean(p))
	if err != nil {
		return nil, fmt.Errorf("failed to parse default cache url: %w", err)
	}
	return u, nil
}

// NewFs creates a new versioned filesystem store rooted at baseUrl.
func NewFs(baseUrl *urlz.Url) (*Fs, error) {
	if baseUrl == nil {
		def, err := DefaultBaseUrl()
		if err != nil {
			return nil, fmt.Errorf("failed to resolve default cache url: %w", err)
		}
		baseUrl = def
	}
	return &Fs{
		baseUrl: baseUrl,
	}, nil
}

// BaseUrl returns the root URL of the cache store.
func (f *Fs) BaseUrl() *urlz.Url {
	return f.baseUrl
}

func (f *Fs) fileUrl(name string) *urlz.Url {
	safeName := strings.ReplaceAll(name, "/", "_")
	safeName = strings.ReplaceAll(safeName, "\\", "_")
	return f.baseUrl.MustJoinPathString(safeName)
}

// ResolveUrl returns the *urlz.Url for the released version's blob.bin.
func (f *Fs) ResolveUrl(ctx context.Context, name string) *urlz.Url {
	f.mu.RLock()
	defer f.mu.RUnlock()

	fileUrl := f.fileUrl(name)
	verText, _ := f.readText(ctx, fileUrl.MustJoinPathString("version.txt"))
	ver := strings.TrimSpace(verText)
	return fileUrl.MustJoinPathString("v"+ver, "blob.bin")
}

// ResolveVersionUrl returns the *urlz.Url for a specific version's blob.bin.
func (f *Fs) ResolveVersionUrl(ctx context.Context, name string, version string) *urlz.Url {
	f.mu.RLock()
	defer f.mu.RUnlock()

	return f.fileUrl(name).MustJoinPathString("v"+version, "blob.bin")
}

// Resolve returns the filesystem path string for the released version's blob.bin.
func (f *Fs) Resolve(ctx context.Context, name string) string {
	u := f.ResolveUrl(ctx, name)
	if u.Scheme == "file" && u.Path != nil {
		return filepath.Clean(u.Path.String())
	}
	return u.String()
}

// Get resolves the released version of a file, or returns nil if not found.
func (f *Fs) Get(ctx context.Context, name string) (*FileRef, error) {
	f.mu.RLock()
	defer f.mu.RUnlock()

	fileUrl := f.fileUrl(name)

	releasedVersion, err := f.readText(ctx, fileUrl.MustJoinPathString("version.txt"))
	if err != nil {
		return nil, fmt.Errorf("fs: failed to read version.txt for %s: %w", name, err)
	}
	ver := strings.TrimSpace(releasedVersion)
	if ver == "" {
		return nil, nil
	}

	etag, err := f.readText(ctx, fileUrl.MustJoinPathString("v"+ver, "etag.txt"))
	if err != nil {
		etag = ""
	}

	checkedAt, _ := f.readText(ctx, fileUrl.MustJoinPathString("checkedat.txt"))

	return &FileRef{
		Name:      name,
		Version:   ver,
		Etag:      strings.TrimSpace(etag),
		CheckedAt: strings.TrimSpace(checkedAt),
	}, nil
}

// Create stores a new version of an asset and updates checkedat.txt.
func (f *Fs) Create(ctx context.Context, name string, etag string) (*FileRef, error) {
	f.mu.Lock()
	defer f.mu.Unlock()

	fileUrl := f.fileUrl(name)

	var vDirs []string
	_ = fsz.Lister(ctx, fileUrl, fsz.Walker{
		Pager: func(page []*fsz.FileStat, _ string) error {
			for _, item := range page {
				if item.Url != nil {
					baseName := filepath.Base(item.Url.Path.String())
					if item.Url.Path.HasEndingSlash() && strings.HasPrefix(baseName, "v") {
						vDirs = append(vDirs, baseName)
					}
				}
			}
			return nil
		},
	})

	if len(vDirs) > 0 {
		sort.Strings(vDirs)
		latest := vDirs[len(vDirs)-1]
		latestEtag, err := f.readText(ctx, fileUrl.MustJoinPathString(latest, "etag.txt"))
		if err == nil && strings.TrimSpace(latestEtag) == etag {
			ver := strings.TrimPrefix(latest, "v")
			return &FileRef{
				Name:    name,
				Version: ver,
				Etag:    etag,
			}, nil
		}
	}

	version := time.Now().UTC().Format("2006-01-02T15:04:05.000Z")
	verDirUrl := fileUrl.MustJoinPathString("v" + version)
	etagUrl := verDirUrl.MustJoinPathString("etag.txt")

	if err := fsz.Upload(ctx, etagUrl, nil, strings.NewReader(etag)); err != nil {
		return nil, fmt.Errorf("failed to upload etag to %s: %w", etagUrl, err)
	}

	return &FileRef{
		Name:    name,
		Version: version,
		Etag:    etag,
	}, nil
}

// Release marks a version as the released (current) version and updates checkedat.txt.
// If beforeRelease callback is provided, it is executed before publishing version.txt.
func (f *Fs) Release(ctx context.Context, name string, version string, beforeRelease BeforeReleaseFunc) (*FileRef, error) {
	f.mu.Lock()
	defer f.mu.Unlock()

	fileUrl := f.fileUrl(name)
	verDirUrl := fileUrl.MustJoinPathString("v" + version)
	blobUrl := verDirUrl.MustJoinPathString("blob.bin")

	stat, err := fsz.Stat(ctx, blobUrl)
	if err != nil || stat == nil {
		return nil, fmt.Errorf("fs: version %s of %s does not exist or has no blob.bin", version, name)
	}

	if beforeRelease != nil {
		var p *pathz.Path
		if blobUrl.Path != nil {
			p = blobUrl.Path.Clone()
		}
		if err := beforeRelease(ctx, p); err != nil {
			return nil, fmt.Errorf("fs: before-release callback failed for %s version %s: %w", name, version, err)
		}
	}

	verFileUrl := fileUrl.MustJoinPathString("version.txt")
	if err := fsz.Upload(ctx, verFileUrl, nil, strings.NewReader(version)); err != nil {
		return nil, fmt.Errorf("failed to write version.txt: %w", err)
	}

	checkedAt := f.touchLocked(ctx, name)

	_ = f.cleanFileLocked(ctx, name, version)

	etag, err := f.readText(ctx, verDirUrl.MustJoinPathString("etag.txt"))
	if err != nil {
		return nil, fmt.Errorf("fs: failed to read etag for %s version %s: %w", name, version, err)
	}

	return &FileRef{
		Name:      name,
		Version:   version,
		Etag:      strings.TrimSpace(etag),
		CheckedAt: checkedAt,
	}, nil
}

// Touch updates checkedat.txt with the current timestamp.
func (f *Fs) Touch(ctx context.Context, name string) string {
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.touchLocked(ctx, name)
}

func (f *Fs) touchLocked(ctx context.Context, name string) string {
	fileUrl := f.fileUrl(name)
	ts := time.Now().UTC().Format("2006-01-02T15:04:05.000Z")
	checkedUrl := fileUrl.MustJoinPathString("checkedat.txt")
	err := fsz.Upload(ctx, checkedUrl, nil, strings.NewReader(ts))
	errorz.Check(err)
	return ts
}

// Discard removes an unreleased version directory.
func (f *Fs) Discard(ctx context.Context, name string, version string) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	verDirUrl := f.fileUrl(name).MustJoinPathString("v" + version)
	return fsz.RmTree(ctx, verDirUrl)
}

// CleanFile removes older versions of a file, keeping only the released one.
func (f *Fs) CleanFile(ctx context.Context, name string) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	fileUrl := f.fileUrl(name)
	releasedVersion, err := f.readText(ctx, fileUrl.MustJoinPathString("version.txt"))
	if err != nil {
		return fmt.Errorf("fs: failed to read version.txt for %s: %w", name, err)
	}
	ver := strings.TrimSpace(releasedVersion)
	if ver == "" {
		return nil
	}
	return f.cleanFileLocked(ctx, name, ver)
}

func (f *Fs) cleanFileLocked(ctx context.Context, name string, keepVersion string) error {
	keep := "v" + keepVersion
	fileUrl := f.fileUrl(name)

	var toDelete []*urlz.Url
	_ = fsz.Lister(ctx, fileUrl, fsz.Walker{
		Pager: func(page []*fsz.FileStat, _ string) error {
			for _, item := range page {
				if item.Url != nil {
					baseName := filepath.Base(item.Url.Path.String())
					if item.Url.Path.HasEndingSlash() && strings.HasPrefix(baseName, "v") && baseName != keep {
						toDelete = append(toDelete, item.Url)
					}
				}
			}
			return nil
		},
	})

	for _, dirUrl := range toDelete {
		_ = fsz.RmTree(ctx, dirUrl)
	}

	return nil
}

// Wipe removes all files and directories from the cache store.
func (f *Fs) Wipe(ctx context.Context) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	if err := fsz.RmTree(ctx, f.baseUrl); err != nil {
		return fmt.Errorf("fs: failed to wipe cache: %w", err)
	}
	return nil
}

func (f *Fs) readText(ctx context.Context, u *urlz.Url) (string, error) {
	var content string
	err := fsz.Download(ctx, u, func(found bool, _ http.Header, reader io.Reader) error {
		if !found || reader == nil {
			return nil
		}
		raw, err := io.ReadAll(reader)
		if err != nil {
			return err
		}
		content = string(bytes.TrimSpace(raw))
		return nil
	})
	if err != nil {
		return "", err
	}
	return content, nil
}
