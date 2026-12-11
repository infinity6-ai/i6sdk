package tasks

import (
	"archive/tar"
	"compress/gzip"
	"context"
	"io"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksBundleSdkDocs(t *testing.T) {
	t.Parallel()
	ctx := context.Background()

	type testScenario struct {
		version     string
		isEdge      bool
		wantTarName string
		wantEdgeTar bool
		wantDistSub string
		wantBaseUrl string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir := t.TempDir()

		// Setup mock sdkdocs/stzfiles structure
		stzDir := filepath.Join(tmpDir, "sdkdocs", "stzfiles")
		docApisDir := filepath.Join(stzDir, "docapis", "dataset")
		require.NoError(t, os.MkdirAll(docApisDir, 0o755))

		// Create files to be included
		indexContent := `<!DOCTYPE html><html><head><link rel="canonical" href="__i6_docsbaseurl__/index.html"></head><body>Docs</body></html>`
		require.NoError(t, os.WriteFile(filepath.Join(stzDir, "index.html"), []byte(indexContent), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(stzDir, "docs.css"), []byte("body { margin: 0; }"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(stzDir, "docs.js"), []byte("console.log('docs');"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(stzDir, "sitemap.xml"), []byte("<url><loc>__i6_docsbaseurl__/index.html</loc></url>"), 0o644))

		apiContent := `<html><head><link rel="canonical" href="__i6_docsbaseurl__/docapis/dataset/test.html"></head></html>`
		require.NoError(t, os.WriteFile(filepath.Join(docApisDir, "test.html"), []byte(apiContent), 0o644))

		// Create internal files that must be excluded from bundle
		templatesDir := filepath.Join(stzDir, "templates")
		require.NoError(t, os.MkdirAll(templatesDir, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(templatesDir, "api.html"), []byte("template"), 0o644))

		testDir := filepath.Join(stzDir, "test")
		require.NoError(t, os.MkdirAll(testDir, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(testDir, "test.js"), []byte("test"), 0o644))

		require.NoError(t, os.WriteFile(filepath.Join(stzDir, "test.html"), []byte("test runner"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(stzDir, "stzfiles.txt"), []byte("staticz"), 0o644))

		r := execllel.New(ctx, execllel.Options{
			SuppressLifecycleLog: true,
		})
		defer func() {
			_ = r.Close()
		}()

		BundleSdkDocs(r, tmpDir, s.version, s.isEdge)

		// 1. Verify tarball in sdkdocs/dist
		distDir := filepath.Join(tmpDir, "sdkdocs", "dist")
		tarPath := filepath.Join(distDir, s.wantTarName)
		require.FileExists(t, tarPath)

		if s.wantEdgeTar {
			require.FileExists(t, filepath.Join(distDir, "i6sdkdocs-edge.tar.gz"))
		} else {
			require.NoFileExists(t, filepath.Join(distDir, "i6sdkdocs-edge.tar.gz"))
		}

		// Inspect tarball contents
		f, err := os.Open(tarPath)
		require.NoError(t, err)
		defer f.Close()

		gzr, err := gzip.NewReader(f)
		require.NoError(t, err)
		defer gzr.Close()

		tr := tar.NewReader(gzr)
		var filesInTar []string
		for {
			hdr, err := tr.Next()
			if err == io.EOF {
				break
			}
			require.NoError(t, err)
			filesInTar = append(filesInTar, hdr.Name)
		}

		require.Contains(t, filesInTar, "index.html")
		require.Contains(t, filesInTar, "docs.css")
		require.Contains(t, filesInTar, "docs.js")
		require.Contains(t, filesInTar, "sitemap.xml")
		require.Contains(t, filesInTar, "docapis/dataset/test.html")

		// Verify excluded files
		for _, f := range filesInTar {
			require.NotEqual(t, "templates", f)
			require.NotEqual(t, "templates/api.html", f)
			require.NotEqual(t, "test", f)
			require.NotEqual(t, "test/test.js", f)
			require.NotEqual(t, "test.html", f)
			require.NotEqual(t, "stzfiles.txt", f)
		}

		// 2. Verify channel staging in dist/sdkdocs/<channel>
		channelDir := filepath.Join(tmpDir, "dist", "sdkdocs", s.wantDistSub)
		require.DirExists(t, channelDir)
		require.FileExists(t, filepath.Join(channelDir, "index.html"))
		require.FileExists(t, filepath.Join(channelDir, "docs.css"))
		require.FileExists(t, filepath.Join(channelDir, "docapis", "dataset", "test.html"))

		// Ensure no tarballs in gh-pages channel directory
		entries, err := os.ReadDir(channelDir)
		require.NoError(t, err)
		for _, e := range entries {
			require.False(t, e.IsDir() && e.Name() == "templates", "templates directory must be excluded")
			require.False(t, e.IsDir() && e.Name() == "test", "test directory must be excluded")
			require.NotContains(t, e.Name(), ".tar.gz", "tar.gz must not be in gh-pages channel directory")
		}

		// Verify placeholder URL replacement
		channelIndexBytes, err := os.ReadFile(filepath.Join(channelDir, "index.html"))
		require.NoError(t, err)
		require.Contains(t, string(channelIndexBytes), s.wantBaseUrl)
		require.NotContains(t, string(channelIndexBytes), "__i6_docsbaseurl__")

		channelSitemapBytes, err := os.ReadFile(filepath.Join(channelDir, "sitemap.xml"))
		require.NoError(t, err)
		require.Contains(t, string(channelSitemapBytes), s.wantBaseUrl)
		require.NotContains(t, string(channelSitemapBytes), "__i6_docsbaseurl__")
	}

	t.Run("Bundles sdkdocs for versioned release into latest channel", func(t *testing.T) {
		check(t, testScenario{
			version:     "v0.5.0",
			isEdge:      false,
			wantTarName: "i6sdkdocs-0.5.0.tar.gz",
			wantEdgeTar: false,
			wantDistSub: "latest",
			wantBaseUrl: PublicDocsBaseUrl,
		})
	})

	t.Run("Bundles sdkdocs for edge pre-release into edge channel", func(t *testing.T) {
		check(t, testScenario{
			version:     "v0.5.1",
			isEdge:      true,
			wantTarName: "i6sdkdocs-0.0.0-dev.tar.gz",
			wantEdgeTar: true,
			wantDistSub: "edge",
			wantBaseUrl: PublicDocsEdgeBaseUrl,
		})
	})
}
