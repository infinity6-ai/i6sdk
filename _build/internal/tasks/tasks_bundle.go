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
	"regexp"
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

// SetPyprojectVersion updates the version = "..." field in a pyproject.toml file.
func SetPyprojectVersion(pyprojectPath, newVersion string) error {
	data, err := os.ReadFile(pyprojectPath)
	if err != nil {
		return fmt.Errorf("failed to read %s: %w", pyprojectPath, err)
	}

	re := regexp.MustCompile(`(?m)^version\s*=\s*"[^"]*"`)
	if !re.Match(data) {
		return fmt.Errorf("no version field found in %s", pyprojectPath)
	}

	updated := re.ReplaceAll(data, []byte(fmt.Sprintf(`version = "%s"`, newVersion)))
	if err := os.WriteFile(pyprojectPath, updated, 0o644); err != nil {
		return fmt.Errorf("failed to write %s: %w", pyprojectPath, err)
	}
	return nil
}

func copyFile(src, dst string) error {
	data, err := os.ReadFile(src)
	if err != nil {
		return fmt.Errorf("failed to read %s: %w", src, err)
	}
	if err := os.WriteFile(dst, data, 0o644); err != nil {
		return fmt.Errorf("failed to write %s: %w", dst, err)
	}
	return nil
}

// BundleSdkPy builds the Python distribution wheel and source tarball,
// and stages the artifacts in sdkpy/dist and monorepo dist/sdkpy/.
func BundleSdkPy(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	pyVer := strings.TrimPrefix(version, "v")
	if isEdge {
		pyVer = "0.0.0.dev0"
	}

	pyprojectPath := filepath.Join(repoDir, "sdkpy", "pyproject.toml")
	must.Must(SetPyprojectVersion(pyprojectPath, pyVer))

	stageDir := must.Must1(os.MkdirTemp("", "i6sdkpy-build-*"))
	defer os.RemoveAll(stageDir)

	// Build wheel and sdist into stageDir
	r.Push(r.Command("id:bundle-sdkpy", "python3", "-m", "build", "sdkpy", "-o", stageDir).WithDir(repoDir)).MustWait()

	// Stage into sdkpy/dist
	sdkpyDist := filepath.Join(repoDir, "sdkpy", "dist")
	_ = os.RemoveAll(sdkpyDist)
	must.Must(os.MkdirAll(sdkpyDist, 0o755))
	must.Must(copyDirFiles(stageDir, sdkpyDist))

	// Find the built wheel and tarball
	entries := must.Must1(os.ReadDir(stageDir))
	var whlName, tarName string
	for _, e := range entries {
		if strings.HasSuffix(e.Name(), ".whl") {
			whlName = e.Name()
		} else if strings.HasSuffix(e.Name(), ".tar.gz") {
			tarName = e.Name()
		}
	}
	if whlName == "" || tarName == "" {
		panic(fmt.Errorf("expected .whl and .tar.gz in %s, found %v", stageDir, entries))
	}

	whlStagePath := filepath.Join(stageDir, whlName)
	tarStagePath := filepath.Join(stageDir, tarName)

	if isEdge {
		edgeDir := filepath.Join(repoDir, "dist", "sdkpy", "edge")
		must.Must(os.MkdirAll(edgeDir, 0o755))
		must.Must(copyDirFiles(stageDir, edgeDir))
		must.Must(copyFile(whlStagePath, filepath.Join(edgeDir, "i6sdkpy-edge-py3-none-any.whl")))
		must.Must(copyFile(tarStagePath, filepath.Join(edgeDir, "i6sdkpy-edge.tar.gz")))
	} else {
		tagDir := filepath.Join(repoDir, "dist", "sdkpy", version)
		latestDir := filepath.Join(repoDir, "dist", "sdkpy", "latest")
		must.Must(os.MkdirAll(tagDir, 0o755))
		must.Must(os.MkdirAll(latestDir, 0o755))

		must.Must(copyDirFiles(stageDir, tagDir))
		must.Must(copyDirFiles(stageDir, latestDir))

		must.Must(copyFile(whlStagePath, filepath.Join(latestDir, "i6sdkpy-latest-py3-none-any.whl")))
		must.Must(copyFile(tarStagePath, filepath.Join(latestDir, "i6sdkpy-latest.tar.gz")))
	}
}

// SetPackageJsonVersion updates the "version": "..." field in a package.json file.
func SetPackageJsonVersion(pkgJsonPath, newVersion string) error {
	data, err := os.ReadFile(pkgJsonPath)
	if err != nil {
		return fmt.Errorf("failed to read %s: %w", pkgJsonPath, err)
	}

	re := regexp.MustCompile(`(?m)"version"\s*:\s*"[^"]*"`)
	if !re.Match(data) {
		return fmt.Errorf("no version field found in %s", pkgJsonPath)
	}

	updated := re.ReplaceAll(data, []byte(fmt.Sprintf(`"version": "%s"`, newVersion)))
	if err := os.WriteFile(pkgJsonPath, updated, 0o644); err != nil {
		return fmt.Errorf("failed to write %s: %w", pkgJsonPath, err)
	}
	return nil
}

// archiveDirTarGz archives all files and directories inside srcDir into destTarGzPath.
func archiveDirTarGz(srcDir, destTarGzPath string) error {
	f, err := os.Create(destTarGzPath)
	if err != nil {
		return fmt.Errorf("failed to create destination tar.gz %s: %w", destTarGzPath, err)
	}
	defer f.Close()

	gw := gzip.NewWriter(f)
	defer gw.Close()

	tw := tar.NewWriter(gw)
	defer tw.Close()

	err = filepath.Walk(srcDir, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if path == srcDir {
			return nil
		}

		relPath, err := filepath.Rel(srcDir, path)
		if err != nil {
			return err
		}

		hdr, err := tar.FileInfoHeader(info, "")
		if err != nil {
			return err
		}
		hdr.Name = filepath.ToSlash(relPath)

		if err := tw.WriteHeader(hdr); err != nil {
			return err
		}

		if info.IsDir() {
			return nil
		}

		file, err := os.Open(path)
		if err != nil {
			return err
		}
		defer file.Close()

		if _, err := io.Copy(tw, file); err != nil {
			return err
		}
		return nil
	})
	if err != nil {
		return fmt.Errorf("failed to archive directory %s: %w", srcDir, err)
	}

	if err := tw.Close(); err != nil {
		return fmt.Errorf("failed to close tar writer: %w", err)
	}
	if err := gw.Close(); err != nil {
		return fmt.Errorf("failed to close gzip writer: %w", err)
	}
	return nil
}

func copyDirAll(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, info.Mode())
		}
		return copyFile(path, target)
	})
}

// BundleSdkWeb compiles TypeScript declarations, builds JavaScript bundles via esbuild,
// packages tarballs, and stages outputs into sdkweb/dist and monorepo dist/sdkweb/.
func BundleSdkWeb(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	webVer := strings.TrimPrefix(version, "v")
	if isEdge {
		webVer = "0.0.0-dev"
	}

	sdkwebDir := filepath.Join(repoDir, "sdkweb")
	pkgJsonPath := filepath.Join(sdkwebDir, "package.json")
	must.Must(SetPackageJsonVersion(pkgJsonPath, webVer))

	// Ensure node_modules exists
	if _, err := os.Stat(filepath.Join(sdkwebDir, "node_modules")); os.IsNotExist(err) {
		r.Push(r.Command("id:sdkweb:npm-install", "npm", "install").WithDir(sdkwebDir)).MustWait()
	}

	sdkwebDist := filepath.Join(sdkwebDir, "dist")
	_ = os.RemoveAll(sdkwebDist)
	must.Must(os.MkdirAll(sdkwebDist, 0o755))

	// 1. Emit types with npx tsc
	r.Push(r.Command("id:sdkweb:tsc", "npx", "tsc").WithDir(sdkwebDir)).MustWait()

	// 2. Stitch .d.ts files into dist/bundle/i6sdkweb.d.ts
	typesDir := filepath.Join(sdkwebDist, "types")
	bundleDir := filepath.Join(sdkwebDist, "bundle")
	must.Must(os.MkdirAll(bundleDir, 0o755))

	var dtsContent []byte
	_ = filepath.Walk(typesDir, func(path string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() && strings.HasSuffix(path, ".d.ts") {
			data, err := os.ReadFile(path)
			if err == nil {
				dtsContent = append(dtsContent, data...)
				dtsContent = append(dtsContent, '\n')
			}
		}
		return nil
	})
	must.Must(os.WriteFile(filepath.Join(bundleDir, "i6sdkweb.d.ts"), dtsContent, 0o644))

	// 3. Find all JS files in src/main
	srcMainDir := filepath.Join(sdkwebDir, "src", "main")
	var jsFiles []string
	_ = filepath.Walk(srcMainDir, func(path string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() && strings.HasSuffix(path, ".js") {
			rel, _ := filepath.Rel(sdkwebDir, path)
			jsFiles = append(jsFiles, rel)
		}
		return nil
	})
	sort.Strings(jsFiles)

	// 4. Build bundles and modules via esbuild in parallel
	r.Push(r.Command("id:sdkweb:esbuild-bundle", "npx", "esbuild", "src/main/index.js", "--bundle", "--sourcemap", "--outfile=dist/bundle/i6sdkweb.js").WithDir(sdkwebDir))
	r.Push(r.Command("id:sdkweb:esbuild-min", "npx", "esbuild", "src/main/index.js", "--bundle", "--minify", "--sourcemap", "--outfile=dist/bundle/i6sdkweb.min.js").WithDir(sdkwebDir))

	modArgs := append([]string{"npx", "esbuild"}, jsFiles...)
	modArgs = append(modArgs, "--outdir=dist/module")
	r.Push(r.Command("id:sdkweb:esbuild-module", modArgs...).WithDir(sdkwebDir))

	minModArgs := append([]string{"npx", "esbuild"}, jsFiles...)
	minModArgs = append(minModArgs, "--minify", "--outdir=dist/module-min")
	r.Push(r.Command("id:sdkweb:esbuild-module-min", minModArgs...).WithDir(sdkwebDir))

	r.MustWait()

	// 5. Stage distribution outputs
	tarName := fmt.Sprintf("i6sdkweb-%s.tar.gz", webVer)
	if isEdge {
		edgeDir := filepath.Join(repoDir, "dist", "sdkweb", "edge")
		must.Must(os.MkdirAll(edgeDir, 0o755))
		must.Must(copyDirAll(sdkwebDist, edgeDir))

		edgeTarPath := filepath.Join(edgeDir, "i6sdkweb-edge.tar.gz")
		must.Must(archiveDirTarGz(sdkwebDist, edgeTarPath))
	} else {
		tagDir := filepath.Join(repoDir, "dist", "sdkweb", version)
		latestDir := filepath.Join(repoDir, "dist", "sdkweb", "latest")
		must.Must(os.MkdirAll(tagDir, 0o755))
		must.Must(os.MkdirAll(latestDir, 0o755))

		must.Must(copyDirAll(sdkwebDist, tagDir))
		must.Must(copyDirAll(sdkwebDist, latestDir))

		tagTarPath := filepath.Join(tagDir, tarName)
		must.Must(archiveDirTarGz(sdkwebDist, tagTarPath))
		must.Must(copyFile(tagTarPath, filepath.Join(latestDir, tarName)))
		must.Must(copyFile(tagTarPath, filepath.Join(latestDir, "i6sdkweb-latest.tar.gz")))
	}
}


