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
	// DefaultBaseURL is the public CDN origin for CLI release distributions.
	DefaultBaseURL = "https://sdk.lp.infinity6.ai/release/i6"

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

// ResolveBaseURL returns the configured or default CDN base URL.
func ResolveBaseURL() string {
	if u := strings.TrimSpace(os.Getenv("I6_CLI_UPDATE_URL")); u != "" {
		return strings.TrimSuffix(u, "/")
	}
	return DefaultBaseURL
}

// ResolveChannel determines the target update channel.
func ResolveChannel(targetVersion string) string {
	t := strings.TrimSpace(strings.ToLower(targetVersion))
	if t == ChannelEdge {
		return ChannelEdge
	}
	if t == ChannelLatest {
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
	// Default to latest
	return ChannelLatest
}

// FetchManifest retrieves the version.json manifest for the given channel.
func FetchManifest(ctx context.Context, channel string) (*Manifest, error) {
	baseURL := ResolveBaseURL()
	manifestURL := fmt.Sprintf("%s/%s/version.json", baseURL, channel)

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, manifestURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create manifest request: %w", err)
	}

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
	baseURL := ResolveBaseURL()
	base64Filename := asset.Base64File
	if base64Filename == "" {
		base64Filename = asset.Archive + ".base64.txt"
	}

	// 1. Try downloading .base64.txt first (bypasses enterprise firewalls that block binary downloads)
	base64URL := fmt.Sprintf("%s/%s/%s", baseURL, channel, base64Filename)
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
	archiveURL := fmt.Sprintf("%s/%s/%s", baseURL, channel, asset.Archive)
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
