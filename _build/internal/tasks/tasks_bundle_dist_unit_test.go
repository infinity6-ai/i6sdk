package tasks

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksBundleDist(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	root := repoRoot(t)
	tmpDir := t.TempDir()

	// 1. Setup mock i6cli
	cliDir := filepath.Join(tmpDir, "i6cli")
	require.NoError(t, os.MkdirAll(cliDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(cliDir, "go.mod"), []byte("module test.cli\n\ngo 1.22\n"), 0o644))
	require.NoError(t, os.WriteFile(filepath.Join(cliDir, "main.go"), []byte("package main\nfunc main() {}\n"), 0o644))

	// 2. Setup mock sdkpy
	sdkpyDir := filepath.Join(tmpDir, "sdkpy")
	pkgDir := filepath.Join(sdkpyDir, "src", "mypkg")
	require.NoError(t, os.MkdirAll(pkgDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(pkgDir, "__init__.py"), []byte("__version__ = '0.0.1'\n"), 0o644))
	pyprojectContent := `[build-system]
requires = ["setuptools>=61.0"]
build-backend = "setuptools.build_meta"

[project]
name = "mypkg"
version = "0.0.1"
`
	require.NoError(t, os.WriteFile(filepath.Join(sdkpyDir, "pyproject.toml"), []byte(pyprojectContent), 0o644))

	// 3. Setup mock sdkweb
	realSdkWeb := filepath.Join(root, "sdkweb")
	tmpSdkWeb := filepath.Join(tmpDir, "sdkweb")
	require.NoError(t, os.MkdirAll(tmpSdkWeb, 0o755))
	require.NoError(t, copyFile(filepath.Join(realSdkWeb, "package.json"), filepath.Join(tmpSdkWeb, "package.json")))
	require.NoError(t, copyFile(filepath.Join(realSdkWeb, "tsconfig.json"), filepath.Join(tmpSdkWeb, "tsconfig.json")))
	require.NoError(t, copyDirAll(filepath.Join(realSdkWeb, "src"), filepath.Join(tmpSdkWeb, "src")))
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

	if !execz.Cmd("python", "-m", "build", "--version").Capture().Run().IsSuccess() {
		t.Skip("skipping bundle dist test: python -m build is not available in environment")
	}

	require.NotPanics(t, func() {
		BundleDist(r, tmpDir, "v0.9.9", false)
	})

	// Verify all 3 distributions exist in dist/latest only (no versioned directories in dist/)
	require.NoFileExists(t, filepath.Join(tmpDir, "dist", "i6", "v0.9.9", "version.json"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "i6", "latest", "version.json"))

	require.NoFileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "v0.9.9", "mypkg-0.9.9-py3-none-any.whl"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "latest", "i6sdkpy-latest-py3-none-any.whl"))

	require.NoFileExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "v0.9.9", "i6sdkweb-0.9.9.tar.gz"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "latest", "i6sdkweb-latest.tar.gz"))
}
