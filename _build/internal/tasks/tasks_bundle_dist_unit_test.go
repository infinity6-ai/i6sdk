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

	// 4. Setup mock sdkdocs
	sdkdocsDir := filepath.Join(tmpDir, "sdkdocs", "stzfiles")
	require.NoError(t, os.MkdirAll(sdkdocsDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(sdkdocsDir, "index.html"), []byte("<html>Docs</html>"), 0o644))
	require.NoError(t, os.WriteFile(filepath.Join(sdkdocsDir, "docs.css"), []byte("body {}"), 0o644))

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

	// Verify i6cli artifacts in i6cli/dist (for GitHub Releases) and not in repo dist/i6
	require.FileExists(t, filepath.Join(tmpDir, "i6cli", "dist", "version.json"))
	require.NoDirExists(t, filepath.Join(tmpDir, "dist", "i6"))

	// Verify sdkpy artifacts in sdkpy/dist (for GitHub Releases) and not in repo dist/sdkpy
	require.FileExists(t, filepath.Join(tmpDir, "sdkpy", "dist", "mypkg-0.9.9-py3-none-any.whl"))
	require.NoDirExists(t, filepath.Join(tmpDir, "dist", "sdkpy"))

	// Verify sdkweb artifacts in dist/sdkweb/latest (for gh-pages browser CDN) have NO tarballs
	require.NoDirExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "v0.9.9"))
	require.NoFileExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "latest", "i6sdkweb-latest.tar.gz"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "latest", "bundle", "i6sdkweb.js"))

	// Verify sdkdocs artifacts in sdkdocs/dist (for GitHub Releases) and in dist/sdkdocs/latest (for gh-pages)
	require.FileExists(t, filepath.Join(tmpDir, "sdkdocs", "dist", "i6sdkdocs-0.9.9.tar.gz"))
	require.NoFileExists(t, filepath.Join(tmpDir, "dist", "sdkdocs", "latest", "i6sdkdocs-0.9.9.tar.gz"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkdocs", "latest", "index.html"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkdocs", "latest", "docs.css"))
}
