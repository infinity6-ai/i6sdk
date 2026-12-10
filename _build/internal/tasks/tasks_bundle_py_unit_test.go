package tasks

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksSetPyprojectVersion(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()
	tomlPath := filepath.Join(tmpDir, "pyproject.toml")

	initial := `[project]
name = "i6sdkpy"
version = "0.0.1"
description = "Test"
`
	require.NoError(t, os.WriteFile(tomlPath, []byte(initial), 0o644))

	type testScenario struct {
		targetVer string
		wantErr   bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		err := SetPyprojectVersion(tomlPath, s.targetVer)
		if s.wantErr {
			require.Error(t, err)
			return
		}
		require.NoError(t, err)

		data, err := os.ReadFile(tomlPath)
		require.NoError(t, err)
		require.Contains(t, string(data), fmt.Sprintf(`version = "%s"`, s.targetVer))
	}

	t.Run("Sets version correctly", func(t *testing.T) {
		check(t, testScenario{
			targetVer: "1.2.3",
			wantErr:   false,
		})
	})

	t.Run("Fails when version field is missing", func(t *testing.T) {
		invalidPath := filepath.Join(tmpDir, "invalid.toml")
		require.NoError(t, os.WriteFile(invalidPath, []byte("[project]\nname = \"pkg\"\n"), 0o644))
		err := SetPyprojectVersion(invalidPath, "1.0.0")
		require.Error(t, err)
	})
}

func TestUnitTasksBundleSdkPyPipeline(t *testing.T) {
	t.Parallel()
	ctx := context.Background()

	if !execz.Cmd("python", "-m", "build", "--version").Capture().Run().IsSuccess() {
		t.Skip("skipping python bundling test: python -m build is not available in environment")
	}

	setupMockSdkPy := func(t *testing.T) string {
		tmpDir := t.TempDir()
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
		return tmpDir
	}

	t.Run("BundleSdkPy tagged channel", func(t *testing.T) {
		t.Parallel()
		tmpDir := setupMockSdkPy(t)
		r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
		defer func() { _ = r.Close() }()

		require.NotPanics(t, func() {
			BundleSdkPy(r, tmpDir, "v0.5.0", false)
		})

		// Verify sdkpy/dist
		require.FileExists(t, filepath.Join(tmpDir, "sdkpy", "dist", "mypkg-0.5.0-py3-none-any.whl"))
		require.FileExists(t, filepath.Join(tmpDir, "sdkpy", "dist", "mypkg-0.5.0.tar.gz"))

		// Verify dist/sdkpy/v0.5.0
		require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "v0.5.0", "mypkg-0.5.0-py3-none-any.whl"))
		require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "v0.5.0", "mypkg-0.5.0.tar.gz"))

		// Verify dist/sdkpy/latest aliases
		require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "latest", "i6sdkpy-latest-py3-none-any.whl"))
		require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "latest", "i6sdkpy-latest.tar.gz"))
	})

	t.Run("BundleSdkPy edge channel", func(t *testing.T) {
		t.Parallel()
		tmpDir := setupMockSdkPy(t)
		r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
		defer func() { _ = r.Close() }()

		require.NotPanics(t, func() {
			BundleSdkPy(r, tmpDir, "v0.5.0", true)
		})

		// Verify dist/sdkpy/edge aliases
		require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "edge", "i6sdkpy-edge-py3-none-any.whl"))
		require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "edge", "i6sdkpy-edge.tar.gz"))
	})
}
