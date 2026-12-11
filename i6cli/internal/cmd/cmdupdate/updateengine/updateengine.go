package updateengine

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github.com/infinity6-ai/i6sdk/versionz/version"
)

const (
	// DefaultReleasesURL is the public GitHub Releases origin for CLI release distributions.
	DefaultReleasesURL = "https://github.com/infinity6-ai/i6sdk/releases"

	// ChannelLatest selects the stable tagged release channel.
	ChannelLatest = "latest"

	// ChannelEdge selects the continuous main-branch development channel.
	ChannelEdge = "edge"
)

// Manifest describes the release metadata and per-target checksums.
type Manifest struct {
	Version string                 `json:"version"`
	Commit  string                 `json:"commit,omitempty"`
	Date    string                 `json:"date,omitempty"`
	Targets map[string]TargetAsset `json:"targets"`
}

// TargetAsset describes an archive file and its cryptographic digest.
type TargetAsset struct {
	Archive    string `json:"archive"`
	Base64File string `json:"base64_file,omitempty"`
	Sha256     string `json:"sha256"`
}

// TargetKey returns the platform key identifier for the current runtime (e.g. linux-amd64, darwin-arm64).
func TargetKey() string {
	return fmt.Sprintf("%s-%s", runtime.GOOS, runtime.GOARCH)
}

// ExtractCommit extracts the embedded short git commit from a version string (e.g. "v0.0.55-edge.cc3cd2a" -> "cc3cd2a").
func ExtractCommit(v string) string {
	v = strings.TrimSpace(v)
	if idx := strings.Index(v, "-edge."); idx != -1 {
		rest := v[idx+len("-edge."):]
		if dot := strings.IndexAny(rest, "+- "); dot != -1 {
			return rest[:dot]
		}
		return rest
	}
	if idx := strings.Index(v, "+"); idx != -1 {
		return v[idx+1:]
	}
	return ""
}

// IsUpdateAvailable determines if manifest represents a newer or different update than currentVersion.
func IsUpdateAvailable(currentVersion string, manifest *Manifest, channel string) bool {
	if manifest == nil {
		return false
	}
	if manifest.Version != currentVersion {
		return true
	}
	// On the edge channel, even if manifest.Version matches currentVersion,
	// detect if remote commit differs from current build's commit.
	if strings.EqualFold(channel, ChannelEdge) && manifest.Commit != "" {
		currentCommit := ExtractCommit(currentVersion)
		if currentCommit != "" && !strings.EqualFold(currentCommit, manifest.Commit) {
			return true
		}
	}
	return false
}

// ResolveChannel determines the target update channel or explicit version tag.
func ResolveChannel(targetVersion string) string {
	t := strings.TrimSpace(targetVersion)
	lower := strings.ToLower(t)
	if lower == ChannelEdge {
		return ChannelEdge
	}
	if lower == ChannelLatest {
		return ChannelLatest
	}
	// If omitted, infer from current running version
	if t == "" {
		current := version.Version()
		if strings.Contains(strings.ToLower(current), "edge") {
			return ChannelEdge
		}
		return ChannelLatest
	}
	// Explicit version (ensure 'v' prefix)
	if !strings.HasPrefix(lower, "v") {
		return "v" + t
	}
	return t
}

// ResolveAssetURL returns the download URL for an asset given a channel or version.
func ResolveAssetURL(channelOrVersion, filename string) string {
	if custom := strings.TrimSpace(os.Getenv("I6_CLI_UPDATE_URL")); custom != "" {
		custom = strings.TrimSuffix(custom, "/")
		return fmt.Sprintf("%s/%s/%s", custom, channelOrVersion, filename)
	}

	ch := strings.TrimSpace(strings.ToLower(channelOrVersion))
	if ch == ChannelLatest || ch == "" {
		return fmt.Sprintf("%s/latest/download/%s", DefaultReleasesURL, filename)
	}
	if ch == ChannelEdge {
		return fmt.Sprintf("%s/download/edge/%s", DefaultReleasesURL, filename)
	}
	// Pinned version (ensure 'v' prefix)
	tag := channelOrVersion
	if !strings.HasPrefix(strings.ToLower(tag), "v") {
		tag = "v" + tag
	}
	return fmt.Sprintf("%s/download/%s/%s", DefaultReleasesURL, tag, filename)
}

// FetchManifest retrieves the version.json manifest for the given channel or version.
func FetchManifest(ctx context.Context, channel string) (*Manifest, error) {
	manifestURL := ResolveAssetURL(channel, "version.json")

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, manifestURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create manifest request: %w", err)
	}
	req.Header.Set("Cache-Control", "no-cache")
	req.Header.Set("Pragma", "no-cache")

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch release manifest from %s: %w", manifestURL, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("failed to fetch release manifest (HTTP %d from %s)", resp.StatusCode, manifestURL)
	}

	var m Manifest
	if err := json.NewDecoder(resp.Body).Decode(&m); err != nil {
		return nil, fmt.Errorf("failed to decode release manifest: %w", err)
	}
	return &m, nil
}

// DownloadAndVerify downloads the target archive and verifies its SHA256 checksum.
// It prioritizes downloading .base64.txt (firewall bypass) and falls back to raw binary archive.
func DownloadAndVerify(ctx context.Context, channel string, asset TargetAsset) ([]byte, error) {
	base64Filename := asset.Base64File
	if base64Filename == "" {
		base64Filename = asset.Archive + ".base64.txt"
	}

	// 1. Try downloading .base64.txt first (bypasses enterprise firewalls that block binary downloads)
	base64URL := ResolveAssetURL(channel, base64Filename)
	reqB64, err := http.NewRequestWithContext(ctx, http.MethodGet, base64URL, nil)
	if err == nil {
		client := &http.Client{Timeout: 5 * time.Minute}
		respB64, err := client.Do(reqB64)
		if err == nil {
			defer respB64.Body.Close()
			if respB64.StatusCode == http.StatusOK {
				rawPayload, err := io.ReadAll(respB64.Body)
				if err == nil {
					clean := strings.Map(func(r rune) rune {
						if r == '\n' || r == '\r' || r == ' ' || r == '\t' {
							return -1
						}
						return r
					}, string(rawPayload))
					decodedBytes, err := base64.StdEncoding.DecodeString(clean)
					if err == nil {
						hasher := sha256.New()
						hasher.Write(decodedBytes)
						actualHash := hex.EncodeToString(hasher.Sum(nil))
						if strings.EqualFold(actualHash, asset.Sha256) {
							return decodedBytes, nil
						}
					}
				}
			}
		}
	}

	// 2. Fallback to direct archive download
	archiveURL := ResolveAssetURL(channel, asset.Archive)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, archiveURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create download request: %w", err)
	}

	client := &http.Client{Timeout: 5 * time.Minute}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to download archive from %s: %w", archiveURL, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("download failed (HTTP %d from %s)", resp.StatusCode, archiveURL)
	}

	archiveBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read download payload: %w", err)
	}

	hasher := sha256.New()
	hasher.Write(archiveBytes)
	actualHash := hex.EncodeToString(hasher.Sum(nil))

	if !strings.EqualFold(actualHash, asset.Sha256) {
		return nil, fmt.Errorf("checksum mismatch for %s: expected %s, got %s", asset.Archive, asset.Sha256, actualHash)
	}

	return archiveBytes, nil
}

// ExtractBinary extracts the binary content from a .tar.gz, .zip, or raw binary archive.
func ExtractBinary(archiveBytes []byte, archiveName string) ([]byte, error) {
	if strings.HasSuffix(archiveName, ".tar.gz") || strings.HasSuffix(archiveName, ".tgz") {
		gzr, err := gzip.NewReader(bytes.NewReader(archiveBytes))
		if err != nil {
			return nil, fmt.Errorf("failed to create gzip reader: %w", err)
		}
		defer gzr.Close()

		tr := tar.NewReader(gzr)
		for {
			header, err := tr.Next()
			if err == io.EOF {
				break
			}
			if err != nil {
				return nil, fmt.Errorf("failed to read tar header: %w", err)
			}
			if header.Typeflag == tar.TypeReg || header.Typeflag == tar.TypeRegA {
				base := filepath.Base(header.Name)
				if strings.HasPrefix(base, "i6") {
					return io.ReadAll(tr)
				}
			}
		}
		return nil, fmt.Errorf("binary executable not found inside tar.gz archive")
	}

	if strings.HasSuffix(archiveName, ".zip") {
		zr, err := zip.NewReader(bytes.NewReader(archiveBytes), int64(len(archiveBytes)))
		if err != nil {
			return nil, fmt.Errorf("failed to read zip archive: %w", err)
		}
		for _, f := range zr.File {
			base := filepath.Base(f.Name)
			if strings.HasPrefix(base, "i6") {
				rc, err := f.Open()
				if err != nil {
					return nil, fmt.Errorf("failed to open file inside zip: %w", err)
				}
				defer rc.Close()
				return io.ReadAll(rc)
			}
		}
		return nil, fmt.Errorf("binary executable not found inside zip archive")
	}

	// Raw binary
	return archiveBytes, nil
}

// ApplyUpdate replaces the current running binary on disk with the new binary bytes.
func ApplyUpdate(newBinary []byte) (string, error) {
	currentExec, err := os.Executable()
	if err != nil {
		return "", fmt.Errorf("failed to locate current executable: %w", err)
	}
	currentExec, err = filepath.EvalSymlinks(currentExec)
	if err != nil {
		return "", fmt.Errorf("failed to resolve symlink for executable %q: %w", currentExec, err)
	}

	execDir := filepath.Dir(currentExec)
	tempFile, err := os.CreateTemp(execDir, "i6-update-*")
	if err != nil {
		if os.IsPermission(err) {
			return currentExec, fmt.Errorf("permission denied writing to %s. Run: sudo i6 update do", execDir)
		}
		tempFile, err = os.CreateTemp("", "i6-update-*")
		if err != nil {
			return currentExec, fmt.Errorf("failed to create temporary update file: %w", err)
		}
	}
	defer os.Remove(tempFile.Name())

	if _, err := tempFile.Write(newBinary); err != nil {
		_ = tempFile.Close()
		return currentExec, fmt.Errorf("failed to write update binary: %w", err)
	}
	_ = tempFile.Close()

	targetPerm := os.ModePerm
	if info, err := os.Stat(currentExec); err == nil {
		targetPerm = info.Mode().Perm()
	}

	if err := os.Chmod(tempFile.Name(), targetPerm); err != nil {
		return currentExec, fmt.Errorf("failed to set executable permissions: %w", err)
	}

	if runtime.GOOS == "windows" {
		oldExec := currentExec + ".old"
		_ = os.Remove(oldExec)
		if err := os.Rename(currentExec, oldExec); err != nil {
			return currentExec, fmt.Errorf("failed to rename current binary: %w", err)
		}
		if err := os.Rename(tempFile.Name(), currentExec); err != nil {
			_ = os.Rename(oldExec, currentExec) // rollback
			return currentExec, fmt.Errorf("failed to swap new binary: %w", err)
		}
		_ = os.Remove(oldExec)
		return currentExec, nil
	}

	// Unix atomic replace
	if err := os.Rename(tempFile.Name(), currentExec); err != nil {
		if os.IsPermission(err) {
			return currentExec, fmt.Errorf("permission denied updating %s. Run: sudo i6 update do", currentExec)
		}
		return currentExec, fmt.Errorf("failed to replace binary at %s: %w", currentExec, err)
	}

	return currentExec, nil
}
