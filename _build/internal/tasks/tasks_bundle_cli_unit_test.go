package tasks

import (
	"archive/tar"
	"archive/zip"
	"compress/gzip"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksBundleCliArchiveHelpers(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()

	type testScenario struct {
		name    string
		runTest func(t *testing.T)
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		s.runTest(t)
	}

	t.Run("archiveTarGz packages and decompresses correctly", func(t *testing.T) {
		check(t, testScenario{
			name: "archiveTarGz packages and decompresses correctly",
			runTest: func(t *testing.T) {
				binContent := []byte("echo binary executable")
				tarPath := filepath.Join(tmpDir, "test.tar.gz")
				require.NoError(t, archiveTarGz(binContent, "i6", tarPath))

				f, err := os.Open(tarPath)
				require.NoError(t, err)
				defer f.Close()

				gzr, err := gzip.NewReader(f)
				require.NoError(t, err)
				defer gzr.Close()

				tr := tar.NewReader(gzr)
				hdr, err := tr.Next()
				require.NoError(t, err)
				require.Equal(t, "i6", hdr.Name)
				require.Equal(t, int64(len(binContent)), hdr.Size)

				data, err := io.ReadAll(tr)
				require.NoError(t, err)
				require.Equal(t, binContent, data)
			},
		})
	})

	t.Run("archiveZip packages and decompresses correctly", func(t *testing.T) {
		check(t, testScenario{
			name: "archiveZip packages and decompresses correctly",
			runTest: func(t *testing.T) {
				binContent := []byte("echo binary exe")
				zipPath := filepath.Join(tmpDir, "test.zip")
				require.NoError(t, archiveZip(binContent, "i6.exe", zipPath))

				zr, err := zip.OpenReader(zipPath)
				require.NoError(t, err)
				defer zr.Close()

				require.Len(t, zr.File, 1)
				require.Equal(t, "i6.exe", zr.File[0].Name)

				rc, err := zr.File[0].Open()
				require.NoError(t, err)
				defer rc.Close()

				data, err := io.ReadAll(rc)
				require.NoError(t, err)
				require.Equal(t, binContent, data)
			},
		})
	})

	t.Run("writeBase64 and sha256Checksum work accurately", func(t *testing.T) {
		check(t, testScenario{
			name: "writeBase64 and sha256Checksum work accurately",
			runTest: func(t *testing.T) {
				content := []byte("test data for hashing")
				srcPath := filepath.Join(tmpDir, "src.bin")
				require.NoError(t, os.WriteFile(srcPath, content, 0o644))

				b64Path := filepath.Join(tmpDir, "src.base64.txt")
				require.NoError(t, writeBase64(srcPath, b64Path))

				b64Data, err := os.ReadFile(b64Path)
				require.NoError(t, err)
				require.Equal(t, "dGVzdCBkYXRhIGZvciBoYXNoaW5n\n", string(b64Data))

				sum, err := sha256Checksum(srcPath)
				require.NoError(t, err)
				require.NotEmpty(t, sum)
			},
		})
	})
}

func TestUnitTasksBundleCliPipeline(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	tmpDir := t.TempDir()

	cliDir := filepath.Join(tmpDir, "i6cli")
	require.NoError(t, os.MkdirAll(cliDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(cliDir, "go.mod"), []byte("module test.cli\n\ngo 1.22\n"), 0o644))
	mainContent := `package main

import "fmt"

func main() {
	fmt.Println("i6 test cli")
}
`
	require.NoError(t, os.WriteFile(filepath.Join(cliDir, "main.go"), []byte(mainContent), 0o644))

	r := execllel.New(ctx, execllel.Options{
		SuppressLifecycleLog: true,
	})
	defer func() {
		_ = r.Close()
	}()

	require.NotPanics(t, func() {
		BundleCli(r, tmpDir, "v1.2.3", false)
	})

	// Verify i6cli/dist artifacts
	distDir := filepath.Join(cliDir, "dist")
	for _, p := range cliPlatforms {
		require.FileExists(t, filepath.Join(distDir, p.Archive))
		require.FileExists(t, filepath.Join(distDir, p.Archive+".base64.txt"))
	}
	require.FileExists(t, filepath.Join(distDir, "SHA256SUMS"))
	require.FileExists(t, filepath.Join(distDir, "version.json"))

	manifestData, err := os.ReadFile(filepath.Join(distDir, "version.json"))
	require.NoError(t, err)
	var manifest CliVersionManifest
	require.NoError(t, json.Unmarshal(manifestData, &manifest))
	require.Equal(t, "v1.2.3", manifest.Version)
	require.Len(t, manifest.Targets, 5)

	// Verify CLI artifacts remain in i6cli/dist for GitHub Releases without staging into repo dist/i6
	require.NoDirExists(t, filepath.Join(tmpDir, "dist", "i6"))
}

func TestUnitTasksBundleCliLdflagsInjection(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()

	repoRoot, err := filepath.Abs("../../..")
	require.NoError(t, err)
	versionzDir := filepath.Join(repoRoot, "versionz")

	goModContent := fmt.Sprintf(`module testbin

go 1.22

require github.com/infinity6-ai/i6sdk/versionz v0.0.0

replace github.com/infinity6-ai/i6sdk/versionz => %s
`, versionzDir)
	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "go.mod"), []byte(goModContent), 0o644))

	mainContent := `package main

import (
	"fmt"
	"github.com/infinity6-ai/i6sdk/versionz/version"
)

func main() {
	fmt.Print(version.Version())
}
`
	srcFile := filepath.Join(tmpDir, "main.go")
	require.NoError(t, os.WriteFile(srcFile, []byte(mainContent), 0o644))

	tidyRes := execz.Cmd("go", "mod", "tidy").Dir(tmpDir).Capture().Run()
	require.True(t, tidyRes.IsSuccess(), tidyRes.StderrString())

	binFile := filepath.Join(tmpDir, "testbin")
	targetVersion := "v0.0.55-edge.cc3cd2a"
	ldflags := fmt.Sprintf("-s -w -X github.com/infinity6-ai/i6sdk/versionz/version.customVersion=%s", targetVersion)

	res := execz.Cmd("go", "build", "-ldflags="+ldflags, "-o", binFile, ".").Dir(tmpDir).Capture().Run()
	require.True(t, res.IsSuccess(), res.StderrString())

	runRes := execz.Cmd(binFile).Dir(tmpDir).CaptureStdoutOnly().Run()
	require.True(t, runRes.IsSuccess(), runRes.StderrString())
	require.Equal(t, targetVersion, runRes.StdoutString())
}
