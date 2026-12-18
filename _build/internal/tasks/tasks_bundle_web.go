package tasks

import (
	"archive/tar"
	"compress/gzip"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/must"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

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
		if strings.Contains(webVer, "-edge") {
			webVer = strings.ReplaceAll(webVer, "-edge.", "-dev.")
		} else {
			webVer = "0.0.0-dev"
		}
	}

	sdkwebDir := filepath.Join(repoDir, "sdkweb")
	pkgJsonPath := filepath.Join(sdkwebDir, "package.json")
	pkgLockPath := filepath.Join(sdkwebDir, "package-lock.json")
	if isEdge {
		origPkgJson := must.Must1(os.ReadFile(pkgJsonPath))
		var origPkgLock []byte
		if lockData, err := os.ReadFile(pkgLockPath); err == nil {
			origPkgLock = lockData
		}
		defer func() {
			_ = os.WriteFile(pkgJsonPath, origPkgJson, 0o644)
			if origPkgLock != nil {
				_ = os.WriteFile(pkgLockPath, origPkgLock, 0o644)
			}
		}()
	}
	must.Must(SetPackageJsonVersion(pkgJsonPath, webVer))

	// Ensure node_modules exists
	if _, err := os.Stat(filepath.Join(sdkwebDir, "node_modules")); os.IsNotExist(err) {
		r.Push(r.Command("id:sdkweb:npm-install", "npm", "install", "--no-save").WithDir(sdkwebDir)).MustWait()
	}

	sdkwebDist := filepath.Join(sdkwebDir, "dist")
	must.Must(os.RemoveAll(sdkwebDist))
	must.Must(os.MkdirAll(sdkwebDist, 0o755))

	// 1. Emit types with npx tsc
	r.Push(r.Command("id:sdkweb:tsc", "npx", "tsc").WithDir(sdkwebDir)).MustWait()

	// 2. Stitch .d.ts files into dist/bundle/i6sdkweb.d.ts
	typesDir := filepath.Join(sdkwebDist, "types")
	bundleDir := filepath.Join(sdkwebDist, "bundle")
	must.Must(os.MkdirAll(bundleDir, 0o755))

	var dtsContent []byte
	must.Must(filepath.Walk(typesDir, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if !info.IsDir() && strings.HasSuffix(path, ".d.ts") {
			data := must.Must1(os.ReadFile(path))
			dtsContent = append(dtsContent, data...)
			dtsContent = append(dtsContent, '\n')
		}
		return nil
	}))
	must.Must(os.WriteFile(filepath.Join(bundleDir, "i6sdkweb.d.ts"), dtsContent, 0o644))

	// 3. Find all JS files in src/main
	srcMainDir := filepath.Join(sdkwebDir, "src", "main")
	var jsFiles []string
	must.Must(filepath.Walk(srcMainDir, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if !info.IsDir() && strings.HasSuffix(path, ".js") {
			rel := must.Must1(filepath.Rel(sdkwebDir, path))
			jsFiles = append(jsFiles, rel)
		}
		return nil
	}))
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
	tmpArchiveDir := must.Must1(os.MkdirTemp("", "i6sdkweb-archive-*"))
	defer os.RemoveAll(tmpArchiveDir)

	tarName := fmt.Sprintf("i6sdkweb-%s.tar.gz", webVer)
	tmpTarPath := filepath.Join(tmpArchiveDir, tarName)
	must.Must(archiveDirTarGz(sdkwebDist, tmpTarPath))

	// Copy tarball into sdkweb/dist for GitHub Releases upload
	must.Must(copyFile(tmpTarPath, filepath.Join(sdkwebDist, tarName)))

	if isEdge {
		edgeDir := filepath.Join(repoDir, "dist", "sdkweb", "edge")
		_ = os.RemoveAll(edgeDir)
		must.Must(os.MkdirAll(edgeDir, 0o755))
		must.Must(copyDirAll(sdkwebDist, edgeDir))
		for _, e := range must.Must1(os.ReadDir(edgeDir)) {
			if strings.HasSuffix(e.Name(), ".tar.gz") {
				_ = os.Remove(filepath.Join(edgeDir, e.Name()))
			}
		}

		must.Must(copyFile(tmpTarPath, filepath.Join(sdkwebDist, "i6sdkweb-edge.tar.gz")))
	} else {
		latestDir := filepath.Join(repoDir, "dist", "sdkweb", "latest")
		_ = os.RemoveAll(latestDir)
		must.Must(os.MkdirAll(latestDir, 0o755))

		// Copy CDN web assets (bundle/, module/, module-min/, types/) to dist/sdkweb/latest
		must.Must(copyDirAll(sdkwebDist, latestDir))
		for _, e := range must.Must1(os.ReadDir(latestDir)) {
			if strings.HasSuffix(e.Name(), ".tar.gz") {
				_ = os.Remove(filepath.Join(latestDir, e.Name()))
			}
		}
	}
}
