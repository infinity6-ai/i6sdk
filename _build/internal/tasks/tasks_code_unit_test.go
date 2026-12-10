package tasks

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/gox/godev/shgodev"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksShgodev(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	tmpDir := t.TempDir()

	testGoMod := filepath.Join(tmpDir, "go.mod")
	initialMod := `module test.com/myapp

go 1.26.1

require (
	github.com/infinity6-ai/i6sdk/sdkcorez v0.0.1
	github.com/infinity6-ai/i6sdk/versionz v0.0.1
)
`
	require.NoError(t, os.WriteFile(testGoMod, []byte(initialMod), 0o644))

	type testScenario struct {
		args        []string
		checkOutput func(t *testing.T)
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		r := execllel.New(ctx, execllel.Options{
			SuppressLifecycleLog: true,
		})
		defer func() {
			_ = r.Close()
		}()

		cmd := shgodev.Godev.Cmd(r, s.args...)
		require.NoError(t, cmd.Wait())

		if s.checkOutput != nil {
			s.checkOutput(t)
		}
	}

	t.Run("Updates dependency version using shgodev virtual proc", func(t *testing.T) {
		check(t, testScenario{
			args: []string{
				"gomod", "dep", "set-version",
				"--prefix", "github.com/infinity6-ai/i6sdk",
				"--target-version", "v0.0.50",
				"-i", testGoMod,
			},
			checkOutput: func(t *testing.T) {
				data, err := os.ReadFile(testGoMod)
				require.NoError(t, err)
				modStr := string(data)
				require.Contains(t, modStr, "github.com/infinity6-ai/i6sdk/sdkcorez v0.0.50")
				require.Contains(t, modStr, "github.com/infinity6-ai/i6sdk/versionz v0.0.50")
			},
		})
	})

	t.Run("Checks no-replaces successfully on clean go.mod", func(t *testing.T) {
		check(t, testScenario{
			args: []string{
				"gomod", "check", "no-replaces",
				testGoMod,
			},
		})
	})
}

func TestUnitTasksCodeOperations(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	root := repoRoot(t)

	type testScenario struct {
		name string
		run  func(r *execllel.Runner)
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		r := execllel.New(ctx, execllel.Options{
			Dir:                  root,
			SuppressLifecycleLog: true,
		})
		defer func() {
			_ = r.Close()
		}()

		require.NotPanics(t, func() {
			s.run(r)
		})
	}

	t.Run("Fmt succeeds on versionz", func(t *testing.T) {
		check(t, testScenario{
			name: "Fmt succeeds on versionz",
			run: func(r *execllel.Runner) {
				Fmt(r, "versionz", root)
			},
		})
	})

	t.Run("Lint succeeds on versionz", func(t *testing.T) {
		check(t, testScenario{
			name: "Lint succeeds on versionz",
			run: func(r *execllel.Runner) {
				Lint(r, "versionz", root)
			},
		})
	})

	t.Run("CheckUnit succeeds on versionz", func(t *testing.T) {
		check(t, testScenario{
			name: "CheckUnit succeeds on versionz",
			run: func(r *execllel.Runner) {
				CheckUnit(r, filepath.Join(root, "versionz"))
			},
		})
	})

	t.Run("CheckSource succeeds on versionz", func(t *testing.T) {
		check(t, testScenario{
			name: "CheckSource succeeds on versionz",
			run: func(r *execllel.Runner) {
				CheckSource(r, root, "versionz")
			},
		})
	})
}

func TestUnitTasksClean(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	tmpDir := t.TempDir()

	compDir := filepath.Join(tmpDir, "mycomp")
	targetDir := filepath.Join(compDir, "target")
	distDir := filepath.Join(compDir, "dist")
	require.NoError(t, os.MkdirAll(targetDir, 0o755))
	require.NoError(t, os.MkdirAll(distDir, 0o755))
	require.NoError(t, os.WriteFile(filepath.Join(targetDir, "build.bin"), []byte("bin"), 0o644))
	require.NoError(t, os.WriteFile(filepath.Join(distDir, "artifact.tar.gz"), []byte("archive"), 0o644))

	r := execllel.New(ctx, execllel.Options{
		SuppressLifecycleLog: true,
	})
	defer func() {
		_ = r.Close()
	}()

	require.NotPanics(t, func() {
		Clean(r, "mycomp", tmpDir)
	})

	_, errTarget := os.Stat(targetDir)
	require.True(t, os.IsNotExist(errTarget))
	_, errDist := os.Stat(distDir)
	require.True(t, os.IsNotExist(errDist))
}

func TestUnitTasksFailurePanics(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{
		SuppressLifecycleLog: true,
	})
	defer func() {
		_ = r.Close()
	}()

	// Running test on a nonexistent directory must fail and panic via MustWait
	require.Panics(t, func() {
		CheckUnit(r, "nonexistent-dir-xyz")
	})
}
