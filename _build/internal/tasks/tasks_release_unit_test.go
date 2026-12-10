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

func TestUnitTasksPrivateDepsCheck(t *testing.T) {
	t.Parallel()
	type testScenario struct {
		files   map[string]string
		wantErr bool
		errMsg  string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir := t.TempDir()
		for path, content := range s.files {
			fullPath := filepath.Join(tmpDir, path)
			require.NoError(t, os.MkdirAll(filepath.Dir(fullPath), 0o755))
			require.NoError(t, os.WriteFile(fullPath, []byte(content), 0o644))
		}

		err := checkNoPrivateDeps(tmpDir)
		if s.wantErr {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.errMsg)
			return
		}
		require.NoError(t, err)
	}

	t.Run("Clean workspace with public dependencies passes", func(t *testing.T) {
		check(t, testScenario{
			files: map[string]string{
				"main.go": "package main\nimport \"github.com/infinity6-ai/i6sdk\"\n",
				"go.mod":  "module test\nrequire github.com/infinity6-ai/i6sdk v0.0.1\n",
			},
			wantErr: false,
		})
	})

	t.Run("Private import in .go file fails check", func(t *testing.T) {
		check(t, testScenario{
			files: map[string]string{
				"bad.go": "package main\nimport \"go.code.infinity6.ai/private/pkg\"\n",
			},
			wantErr: true,
			errMsg:  "i6sdk cannot use private deps",
		})
	})

	t.Run("Private import in go.mod fails check", func(t *testing.T) {
		check(t, testScenario{
			files: map[string]string{
				"go.mod": "module test\nrequire go.code.infinity6.ai/private/pkg v0.0.1\n",
			},
			wantErr: true,
			errMsg:  "i6sdk cannot use private deps",
		})
	})
}

func TestUnitTasksReleaseExists(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	tmpDir := t.TempDir()

	runGit := func(args ...string) {
		res := execz.Cmd("git", args...).Dir(tmpDir).Run()
		require.True(t, res.IsSuccess(), res.StderrString())
	}

	runGit("init", "-q")
	runGit("config", "user.name", "Test")
	runGit("config", "user.email", "test@test.local")
	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "README.md"), []byte("# test\n"), 0o644))
	runGit("add", "README.md")
	runGit("commit", "-m", "init")
	runGit("tag", "v1.2.3")

	type testScenario struct {
		tag       string
		notFlag   bool
		shouldErr bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.shouldErr {
			require.Panics(t, func() {
				ReleaseExists(r, tmpDir, s.tag, s.notFlag)
			})
			return
		}
		require.NotPanics(t, func() {
			ReleaseExists(r, tmpDir, s.tag, s.notFlag)
		})
	}

	t.Run("Existing tag passes when checking exists", func(t *testing.T) {
		check(t, testScenario{
			tag:       "v1.2.3",
			notFlag:   false,
			shouldErr: false,
		})
	})

	t.Run("Existing tag panics when checking not-exists", func(t *testing.T) {
		check(t, testScenario{
			tag:       "v1.2.3",
			notFlag:   true,
			shouldErr: true,
		})
	})

	t.Run("Non-existing tag panics when checking exists", func(t *testing.T) {
		check(t, testScenario{
			tag:       "v9.9.9",
			notFlag:   false,
			shouldErr: true,
		})
	})

	t.Run("Non-existing tag passes when checking not-exists", func(t *testing.T) {
		check(t, testScenario{
			tag:       "v9.9.9",
			notFlag:   true,
			shouldErr: false,
		})
	})
}

func TestUnitTasksReleaseCodegenClean(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	type testScenario struct {
		dirty  bool
		errMsg string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir := t.TempDir()

		runGit := func(args ...string) {
			res := execz.Cmd("git", args...).Dir(tmpDir).Run()
			require.True(t, res.IsSuccess(), res.StderrString())
		}

		runGit("init", "-q")
		runGit("config", "user.name", "Test")
		runGit("config", "user.email", "test@test.local")
		require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "README.md"), []byte("# test\n"), 0o644))
		runGit("add", "README.md")
		runGit("commit", "-m", "init")

		if s.dirty {
			require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "uncommitted.txt"), []byte("dirty"), 0o644))
		}

		err := ReleaseCodegenClean(r, tmpDir)
		if s.errMsg != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.errMsg)
			return
		}
		require.NoError(t, err)
	}

	t.Run("Clean repository passes", func(t *testing.T) {
		check(t, testScenario{
			dirty:  false,
			errMsg: "",
		})
	})

	t.Run("Dirty repository with uncommitted changes fails fast", func(t *testing.T) {
		check(t, testScenario{
			dirty:  true,
			errMsg: "codegen produced uncommitted changes",
		})
	})
}
