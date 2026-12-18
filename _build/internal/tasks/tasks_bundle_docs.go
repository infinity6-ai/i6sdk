package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/must"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// PublicDocsBaseUrl is the live production CDN base URL for sdkdocs.
const PublicDocsBaseUrl = "https://sdk.lp.infinity6.ai/release/sdkdocs/latest"

// PublicDocsEdgeBaseUrl is the edge CDN base URL for sdkdocs.
const PublicDocsEdgeBaseUrl = "https://sdk.lp.infinity6.ai/release/sdkdocs/edge"

// isDocsIgnoredEntry returns true if the entry should be excluded from production doc distributions.
func isDocsIgnoredEntry(name string) bool {
	switch name {
	case "templates", "test", "test.html", "stzfiles.txt":
		return true
	default:
		return strings.HasPrefix(name, ".")
	}
}

// replaceDocsPublicBaseUrl replaces the __i6_docsbaseurl__ placeholder in HTML and XML files
// with the target public URL.
func replaceDocsPublicBaseUrl(dirPath string, targetBaseUrl string) error {
	return filepath.Walk(dirPath, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if info.IsDir() {
			return nil
		}
		if !strings.HasSuffix(path, ".html") && !strings.HasSuffix(path, ".xml") {
			return nil
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return fmt.Errorf("failed to read doc file for baseUrl replacement %s: %w", path, err)
		}
		content := string(data)
		if strings.Contains(content, "__i6_docsbaseurl__") {
			updated := strings.ReplaceAll(content, "__i6_docsbaseurl__", targetBaseUrl)
			if err := os.WriteFile(path, []byte(updated), info.Mode()); err != nil {
				return fmt.Errorf("failed to write updated doc file %s: %w", path, err)
			}
		}
		return nil
	})
}

// BundleSdkDocs packages the documentation static site into a tarball for GitHub Releases,
// and stages channel outputs into sdkdocs/dist and monorepo dist/sdkdocs/{latest,edge}.
func BundleSdkDocs(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	docsVer := strings.TrimPrefix(version, "v")
	targetBaseUrl := PublicDocsBaseUrl
	if isEdge {
		if strings.Contains(docsVer, "-edge") {
			docsVer = strings.ReplaceAll(docsVer, "-edge.", "-dev.")
		} else {
			docsVer = "0.0.0-dev"
		}
		targetBaseUrl = PublicDocsEdgeBaseUrl
	}

	sdkdocsDir := filepath.Join(repoDir, "sdkdocs")
	stzfilesDir := filepath.Join(sdkdocsDir, "stzfiles")
	sdkdocsDist := filepath.Join(sdkdocsDir, "dist")

	must.Must(os.RemoveAll(sdkdocsDist))
	must.Must(os.MkdirAll(sdkdocsDist, 0o755))

	// If forgez is present in repo, run forgez doc to ensure latest HTML pages are rendered
	forgezDir := filepath.Join(repoDir, "forgez")
	if _, err := os.Stat(filepath.Join(forgezDir, "main.go")); err == nil {
		r.Push(r.Command("id:bundle-sdkdocs:forgez-doc", "go", "run", ".", "doc").WithDir(forgezDir)).MustWait()
	}

	// 1. Stage clean production doc site into temporary staging directory
	stageDir := must.Must1(os.MkdirTemp("", "i6sdkdocs-build-*"))
	defer os.RemoveAll(stageDir)

	entries := must.Must1(os.ReadDir(stzfilesDir))
	for _, entry := range entries {
		name := entry.Name()
		if isDocsIgnoredEntry(name) {
			continue
		}
		srcPath := filepath.Join(stzfilesDir, name)
		dstPath := filepath.Join(stageDir, name)
		if entry.IsDir() {
			must.Must(copyDirAll(srcPath, dstPath))
		} else {
			must.Must(copyFile(srcPath, dstPath))
		}
	}

	// 2. Replace placeholder public base URL in sitemaps and canonical links
	must.Must(replaceDocsPublicBaseUrl(stageDir, targetBaseUrl))

	// 3. Package tarball for GitHub Releases
	tmpArchiveDir := must.Must1(os.MkdirTemp("", "i6sdkdocs-archive-*"))
	defer os.RemoveAll(tmpArchiveDir)

	tarName := fmt.Sprintf("i6sdkdocs-%s.tar.gz", docsVer)
	tmpTarPath := filepath.Join(tmpArchiveDir, tarName)
	must.Must(archiveDirTarGz(stageDir, tmpTarPath))

	// Copy tarball into sdkdocs/dist for GitHub Releases upload
	must.Must(copyFile(tmpTarPath, filepath.Join(sdkdocsDist, tarName)))

	// 4. Stage distribution outputs into monorepo dist/sdkdocs/
	if isEdge {
		edgeDir := filepath.Join(repoDir, "dist", "sdkdocs", "edge")
		_ = os.RemoveAll(edgeDir)
		must.Must(os.MkdirAll(edgeDir, 0o755))
		must.Must(copyDirAll(stageDir, edgeDir))
		for _, e := range must.Must1(os.ReadDir(edgeDir)) {
			if strings.HasSuffix(e.Name(), ".tar.gz") {
				_ = os.Remove(filepath.Join(edgeDir, e.Name()))
			}
		}

		must.Must(copyFile(tmpTarPath, filepath.Join(sdkdocsDist, "i6sdkdocs-edge.tar.gz")))
	} else {
		latestDir := filepath.Join(repoDir, "dist", "sdkdocs", "latest")
		_ = os.RemoveAll(latestDir)
		must.Must(os.MkdirAll(latestDir, 0o755))

		// Copy documentation assets (index.html, docapis/, docfuncs/, etc.) to dist/sdkdocs/latest
		must.Must(copyDirAll(stageDir, latestDir))
		for _, e := range must.Must1(os.ReadDir(latestDir)) {
			if strings.HasSuffix(e.Name(), ".tar.gz") {
				_ = os.Remove(filepath.Join(latestDir, e.Name()))
			}
		}
	}
}
