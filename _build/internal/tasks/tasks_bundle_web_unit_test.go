package tasks

import (
	"archive/tar"
	"compress/gzip"
	"context"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksSetPackageJsonVersion(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()
	pkgPath := filepath.Join(tmpDir, "package.json")

	initial := `{
  "name": "i6sdkweb",
  "version": "0.0.1",
  "description": "test"
}
`
	require.NoError(t, os.WriteFile(pkgPath, []byte(initial), 0o644))

	type testScenario struct {
		targetVer string
		wantErr   bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		err := SetPackageJsonVersion(pkgPath, s.targetVer)
		if s.wantErr {
			require.Error(t, err)
			return
		}
		require.NoError(t, err)

		data, err := os.ReadFile(pkgPath)
		require.NoError(t, err)
		require.Contains(t, string(data), fmt.Sprintf(`"version": "%s"`, s.targetVer))
	}

	t.Run("Sets package.json version correctly", func(t *testing.T) {
		check(t, testScenario{
			targetVer: "1.2.3",
			wantErr:   false,
		})
	})

	t.Run("Fails when version field is missing", func(t *testing.T) {
		invalidPath := filepath.Join(tmpDir, "invalid.json")
		require.NoError(t, os.WriteFile(invalidPath, []byte(`{"name": "pkg"}`), 0o644))
		err := SetPackageJsonVersion(invalidPath, "1.0.0")
		require.Error(t, err)
	})
}

func TestUnitTasksArchiveDirTarGz(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()
	srcDir := filepath.Join(tmpDir, "src")
	subDir := filepath.Join(srcDir, "subdir")
	require.NoError(t, os.MkdirAll(subDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(srcDir, "file1.txt"), []byte("file1 content"), 0o644))
	require.NoError(t, os.WriteFile(filepath.Join(subDir, "file2.txt"), []byte("file2 content"), 0o644))

	tarPath := filepath.Join(tmpDir, "archive.tar.gz")
	require.NoError(t, archiveDirTarGz(srcDir, tarPath))
	require.FileExists(t, tarPath)

	f, err := os.Open(tarPath)
	require.NoError(t, err)
	defer f.Close()

	gzr, err := gzip.NewReader(f)
	require.NoError(t, err)
	defer gzr.Close()

	tr := tar.NewReader(gzr)
	var foundFiles []string
	for {
		hdr, err := tr.Next()
		if err == io.EOF {
			break
		}
		require.NoError(t, err)
		foundFiles = append(foundFiles, hdr.Name)
	}

	require.Contains(t, foundFiles, "file1.txt")
	require.Contains(t, foundFiles, "subdir/file2.txt")
}

func TestUnitTasksCopyDirAll(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()
	srcDir := filepath.Join(tmpDir, "src")
	subDir := filepath.Join(srcDir, "subdir")
	require.NoError(t, os.MkdirAll(subDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(srcDir, "file1.txt"), []byte("content 1"), 0o644))
	require.NoError(t, os.WriteFile(filepath.Join(subDir, "file2.txt"), []byte("content 2"), 0o644))

	dstDir := filepath.Join(tmpDir, "dst")
	require.NoError(t, copyDirAll(srcDir, dstDir))

	require.FileExists(t, filepath.Join(dstDir, "file1.txt"))
	require.FileExists(t, filepath.Join(dstDir, "subdir", "file2.txt"))
}

func TestUnitTasksBundleSdkWeb(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	root := repoRoot(t)
	tmpDir := t.TempDir()

	realSdkWeb := filepath.Join(root, "sdkweb")
	tmpSdkWeb := filepath.Join(tmpDir, "sdkweb")
	require.NoError(t, os.MkdirAll(tmpSdkWeb, 0o755))

	// Copy package.json, package-lock.json, tsconfig.json, and src/
	require.NoError(t, copyFile(filepath.Join(realSdkWeb, "package.json"), filepath.Join(tmpSdkWeb, "package.json")))
	if _, err := os.Stat(filepath.Join(realSdkWeb, "package-lock.json")); err == nil {
		require.NoError(t, copyFile(filepath.Join(realSdkWeb, "package-lock.json"), filepath.Join(tmpSdkWeb, "package-lock.json")))
	}
	require.NoError(t, copyFile(filepath.Join(realSdkWeb, "tsconfig.json"), filepath.Join(tmpSdkWeb, "tsconfig.json")))
	require.NoError(t, copyDirAll(filepath.Join(realSdkWeb, "src"), filepath.Join(tmpSdkWeb, "src")))

	// Symlink node_modules for instant access without re-installing
	realNodeModules := filepath.Join(realSdkWeb, "node_modules")
	if _, err := os.Stat(realNodeModules); err == nil {
		require.NoError(t, os.Symlink(realNodeModules, filepath.Join(tmpSdkWeb, "node_modules")))
	}

	r := execllel.New(ctx, execllel.Options{
		SuppressLifecycleLog: true,
	})
	defer func() {
		_ = r.Close()
	}()

	t.Run("BundleSdkWeb tagged channel", func(t *testing.T) {
		require.NotPanics(t, func() {
			BundleSdkWeb(r, tmpDir, "v0.0.99", false)
		})

		// Verify sdkweb/dist bundle outputs
		distBundle := filepath.Join(tmpSdkWeb, "dist", "bundle")
		require.FileExists(t, filepath.Join(distBundle, "i6sdkweb.js"))
		require.FileExists(t, filepath.Join(distBundle, "i6sdkweb.min.js"))
		require.FileExists(t, filepath.Join(distBundle, "i6sdkweb.d.ts"))
		require.FileExists(t, filepath.Join(tmpSdkWeb, "dist", "i6sdkweb-0.0.99.tar.gz"))

		// Verify no versioned directory created in dist/sdkweb (latest and edge only)
		require.NoDirExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "v0.0.99"))

		// Verify dist/sdkweb/latest has web assets and NO tarballs (tarballs are for GitHub Releases only)
		latestDir := filepath.Join(tmpDir, "dist", "sdkweb", "latest")
		require.NoFileExists(t, filepath.Join(latestDir, "i6sdkweb-latest.tar.gz"))
		require.NoFileExists(t, filepath.Join(latestDir, "i6sdkweb-0.0.99.tar.gz"))
		require.FileExists(t, filepath.Join(latestDir, "bundle", "i6sdkweb.js"))
	})

	t.Run("BundleSdkWeb edge channel", func(t *testing.T) {
		lockPath := filepath.Join(tmpSdkWeb, "package-lock.json")
		var origLock []byte
		if data, err := os.ReadFile(lockPath); err == nil {
			origLock = data
		}

		require.NotPanics(t, func() {
			BundleSdkWeb(r, tmpDir, "v0.0.99", true)
		})

		if origLock != nil {
			afterLock, err := os.ReadFile(lockPath)
			require.NoError(t, err)
			require.Equal(t, string(origLock), string(afterLock), "package-lock.json must remain clean and unmodified after edge bundle")
		}

		edgeDir := filepath.Join(tmpDir, "dist", "sdkweb", "edge")
		require.NoFileExists(t, filepath.Join(edgeDir, "i6sdkweb-edge.tar.gz"))
		require.FileExists(t, filepath.Join(edgeDir, "bundle", "i6sdkweb.js"))
		require.FileExists(t, filepath.Join(tmpSdkWeb, "dist", "i6sdkweb-edge.tar.gz"))
	})
}
