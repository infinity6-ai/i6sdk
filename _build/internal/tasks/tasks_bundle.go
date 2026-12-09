package tasks

import (
	"archive/tar"
	"archive/zip"
	"compress/gzip"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/must"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// CliPlatform defines a cross-compilation target platform for the i6 CLI.
type CliPlatform struct {
	OS      string
	Arch    string
	Archive string
	Bin     string
}

// cliPlatforms defines the 5 supported cross-compilation architectures for i6 CLI.
var cliPlatforms = []CliPlatform{
	{OS: "linux", Arch: "amd64", Archive: "i6-linux-amd64.tar.gz", Bin: "i6"},
	{OS: "linux", Arch: "arm64", Archive: "i6-linux-arm64.tar.gz", Bin: "i6"},
	{OS: "darwin", Arch: "arm64", Archive: "i6-darwin-arm64.tar.gz", Bin: "i6"},
	{OS: "darwin", Arch: "amd64", Archive: "i6-darwin-amd64.tar.gz", Bin: "i6"},
	{OS: "windows", Arch: "amd64", Archive: "i6-windows-amd64.zip", Bin: "i6.exe"},
}

// CliTargetMeta contains artifact metadata for a single CLI platform target.
type CliTargetMeta struct {
	Archive    string `json:"archive"`
	Base64File string `json:"base64_file"`
	Sha256     string `json:"sha256"`
}

// CliVersionManifest defines the version.json manifest schema for CLI distributions.
type CliVersionManifest struct {
	Version string                   `json:"version"`
	Commit  string                   `json:"commit"`
	Date    string                   `json:"date"`
	Targets map[string]CliTargetMeta `json:"targets"`
}

// BundleCli compiles and packages the i6 CLI across all platforms, generates checksums and
// version.json manifest, and stages artifacts for local GitHub Pages distribution.
func BundleCli(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	cliDir := filepath.Join(repoDir, "i6cli")
	distDir := filepath.Join(cliDir, "dist")

	_ = os.RemoveAll(distDir)
	must.Must(os.MkdirAll(distDir, 0o755))

	stageDir := must.Must1(os.MkdirTemp("", "i6cli-build-*"))
	defer os.RemoveAll(stageDir)

	// 1. Cross-compile all platforms in parallel
	for _, p := range cliPlatforms {
		binDest := filepath.Join(stageDir, p.OS+"-"+p.Arch, p.Bin)
		must.Must(os.MkdirAll(filepath.Dir(binDest), 0o755))

		r.Push(r.Command("id:bundle-cli:"+p.OS+"-"+p.Arch,
			"go", "build",
			"-trimpath",
			"-tags", "netgo osusergo",
			"-ldflags=-s -w -extldflags '-static'",
			"-o", binDest,
			".",
		).WithDir(cliDir).WithEnv(
			"CGO_ENABLED=0",
			"GOOS="+p.OS,
			"GOARCH="+p.Arch,
		))
	}
	r.MustWait()

	// 2. Package archives, base64 bypass files, and collect metadata
	targets := make(map[string]CliTargetMeta)
	var sumsLines []string

	for _, p := range cliPlatforms {
		binDest := filepath.Join(stageDir, p.OS+"-"+p.Arch, p.Bin)
		binData := must.Must1(os.ReadFile(binDest))

		archivePath := filepath.Join(distDir, p.Archive)
		if strings.HasSuffix(p.Archive, ".zip") {
			must.Must(archiveZip(binData, p.Bin, archivePath))
		} else {
			must.Must(archiveTarGz(binData, p.Bin, archivePath))
		}

		b64File := p.Archive + ".base64.txt"
		b64Path := filepath.Join(distDir, b64File)
		must.Must(writeBase64(archivePath, b64Path))

		checksum := must.Must1(sha256Checksum(archivePath))
		targetKey := p.OS + "-" + p.Arch
		targets[targetKey] = CliTargetMeta{
			Archive:    p.Archive,
			Base64File: b64File,
			Sha256:     checksum,
		}

		sumsLines = append(sumsLines, fmt.Sprintf("%s  %s", checksum, p.Archive))
	}

	// 3. Write version.json manifest
	manifest := CliVersionManifest{
		Version: version,
		Commit:  getGitCommit(repoDir),
		Date:    time.Now().UTC().Format(time.RFC3339),
		Targets: targets,
	}
	manifestBytes := must.Must1(json.MarshalIndent(manifest, "", "  "))
	must.Must(os.WriteFile(filepath.Join(distDir, "version.json"), append(manifestBytes, '\n'), 0o644))

	// 4. Write SHA256SUMS
	sort.Strings(sumsLines)
	sumsContent := strings.Join(sumsLines, "\n") + "\n"
	must.Must(os.WriteFile(filepath.Join(distDir, "SHA256SUMS"), []byte(sumsContent), 0o644))

	// 5. Stage distribution copies into repo dist/i6/
	if isEdge {
		must.Must(copyDirFiles(distDir, filepath.Join(repoDir, "dist", "i6", "edge")))
	} else {
		must.Must(copyDirFiles(distDir, filepath.Join(repoDir, "dist", "i6", version)))
		must.Must(copyDirFiles(distDir, filepath.Join(repoDir, "dist", "i6", "latest")))
	}
}

func archiveTarGz(binData []byte, binName string, destPath string) error {
	f, err := os.Create(destPath)
	if err != nil {
		return fmt.Errorf("failed to create tar.gz destination %s: %w", destPath, err)
	}
	defer f.Close()

	gw := gzip.NewWriter(f)
	defer gw.Close()

	tw := tar.NewWriter(gw)
	defer tw.Close()

	hdr := &tar.Header{
		Name:    binName,
		Mode:    0o755,
		Size:    int64(len(binData)),
		ModTime: time.Now().UTC(),
	}

	if err := tw.WriteHeader(hdr); err != nil {
		return fmt.Errorf("failed to write tar header for %s: %w", binName, err)
	}

	if _, err := tw.Write(binData); err != nil {
		return fmt.Errorf("failed to write tar body for %s: %w", binName, err)
	}

	if err := tw.Close(); err != nil {
		return fmt.Errorf("failed to close tar writer: %w", err)
	}
	if err := gw.Close(); err != nil {
		return fmt.Errorf("failed to close gzip writer: %w", err)
	}
	return nil
}

func archiveZip(binData []byte, binName string, destPath string) error {
	f, err := os.Create(destPath)
	if err != nil {
		return fmt.Errorf("failed to create zip destination %s: %w", destPath, err)
	}
	defer f.Close()

	zw := zip.NewWriter(f)
	defer zw.Close()

	hdr := &zip.FileHeader{
		Name:     binName,
		Method:   zip.Deflate,
		Modified: time.Now().UTC(),
	}
	hdr.SetMode(0o755)

	w, err := zw.CreateHeader(hdr)
	if err != nil {
		return fmt.Errorf("failed to create zip header for %s: %w", binName, err)
	}

	if _, err := w.Write(binData); err != nil {
		return fmt.Errorf("failed to write zip body for %s: %w", binName, err)
	}

	if err := zw.Close(); err != nil {
		return fmt.Errorf("failed to close zip writer: %w", err)
	}
	return nil
}

func writeBase64(srcPath, destPath string) error {
	data, err := os.ReadFile(srcPath)
	if err != nil {
		return fmt.Errorf("failed to read file for base64 %s: %w", srcPath, err)
	}
	encoded := base64.StdEncoding.EncodeToString(data) + "\n"
	if err := os.WriteFile(destPath, []byte(encoded), 0o644); err != nil {
		return fmt.Errorf("failed to write base64 destination %s: %w", destPath, err)
	}
	return nil
}

func sha256Checksum(filePath string) (string, error) {
	f, err := os.Open(filePath)
	if err != nil {
		return "", fmt.Errorf("failed to open file for sha256 %s: %w", filePath, err)
	}
	defer f.Close()

	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", fmt.Errorf("failed to compute sha256 for %s: %w", filePath, err)
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

func copyDirFiles(srcDir, destDir string) error {
	if err := os.MkdirAll(destDir, 0o755); err != nil {
		return fmt.Errorf("failed to create destination dir %s: %w", destDir, err)
	}
	entries, err := os.ReadDir(srcDir)
	if err != nil {
		return fmt.Errorf("failed to read source dir %s: %w", srcDir, err)
	}
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		srcPath := filepath.Join(srcDir, entry.Name())
		destPath := filepath.Join(destDir, entry.Name())
		data, err := os.ReadFile(srcPath)
		if err != nil {
			return fmt.Errorf("failed to read file %s: %w", srcPath, err)
		}
		if err := os.WriteFile(destPath, data, 0o644); err != nil {
			return fmt.Errorf("failed to write file %s: %w", destPath, err)
		}
	}
	return nil
}

func getGitCommit(repoDir string) string {
	cmd := exec.Command("git", "rev-parse", "--short", "HEAD")
	cmd.Dir = repoDir
	out, err := cmd.Output()
	if err != nil {
		return "unknown"
	}
	return strings.TrimSpace(string(out))
}
