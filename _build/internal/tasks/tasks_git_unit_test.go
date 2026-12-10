package tasks

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/execllel/shs"
	"github.com/stretchr/testify/require"
)

func TestMain(m *testing.M) {
	if shs.Init() {
		return
	}
	os.Exit(m.Run())
}

func repoRoot(t *testing.T) string {
	t.Helper()
	root, err := filepath.Abs("../../..")
	require.NoError(t, err)
	return root
}

func TestUnitTasksLocalGitEnv(t *testing.T) {
	t.Parallel()
	type testScenario struct {
		repoDir   string
		wantKey   string
		wantVal   string
		matchFunc func(env []string) bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		env := LocalGitEnv(s.repoDir)
		require.True(t, s.matchFunc(env))
	}

	t.Run("Sets GOPRIVATE to i6sdk pattern", func(t *testing.T) {
		check(t, testScenario{
			repoDir: "/test/repo",
			matchFunc: func(env []string) bool {
				for _, e := range env {
					if e == "GOPRIVATE=github.com/infinity6-ai/i6sdk/*" {
						return true
					}
				}
				return false
			},
		})
	})

	t.Run("Sets GIT_CONFIG insteadOf redirection for https://github.com/infinity6-ai/i6sdk", func(t *testing.T) {
		check(t, testScenario{
			repoDir: "/test/repo",
			matchFunc: func(env []string) bool {
				hasInsteadOf := false
				hasTarget := false
				for _, e := range env {
					if strings.Contains(e, "insteadOf") {
						hasInsteadOf = true
					}
					if e == "GIT_CONFIG_VALUE_0=https://github.com/infinity6-ai/i6sdk" {
						hasTarget = true
					}
				}
				return hasInsteadOf && hasTarget
			},
		})
	})

	t.Run("Includes GOWORK=off and GOPROXY=direct", func(t *testing.T) {
		check(t, testScenario{
			repoDir: "/test/repo",
			matchFunc: func(env []string) bool {
				hasGoWork := false
				hasGoProxy := false
				for _, e := range env {
					if e == "GOWORK=off" {
						hasGoWork = true
					}
					if e == "GOPROXY=direct" {
						hasGoProxy = true
					}
				}
				return hasGoWork && hasGoProxy
			},
		})
	})
}

func TestUnitTasksGitCodeIsClean(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	tmpDir := t.TempDir()

	runGit := func(args ...string) {
		res := execz.Cmd("git", args...).Dir(tmpDir).Run()
		require.True(t, res.IsSuccess(), res.StderrString())
	}
	runGit("init")
	runGit("config", "user.name", "Test User")
	runGit("config", "user.email", "test@example.com")
	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "README.md"), []byte("# Test\n"), 0o644))
	runGit("add", "README.md")
	runGit("commit", "-m", "initial commit")

	type testScenario struct {
		paths       []string
		setup       func()
		expectPanic bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.setup != nil {
			s.setup()
		}
		r := execllel.New(ctx, execllel.Options{
			SuppressLifecycleLog: true,
		})
		defer func() {
			_ = r.Close()
		}()

		if s.expectPanic {
			require.Panics(t, func() {
				CodeIsClean(r, tmpDir, s.paths...)
			})
		} else {
			require.NotPanics(t, func() {
				CodeIsClean(r, tmpDir, s.paths...)
			})
		}
	}

	t.Run("Clean repository succeeds without panic", func(t *testing.T) {
		check(t, testScenario{
			expectPanic: false,
		})
	})

	t.Run("Specific clean file succeeds without panic", func(t *testing.T) {
		check(t, testScenario{
			paths:       []string{"README.md"},
			expectPanic: false,
		})
	})

	t.Run("Dirty repository panics", func(t *testing.T) {
		check(t, testScenario{
			setup: func() {
				require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "dirty.txt"), []byte("dirty content"), 0o644))
			},
			expectPanic: true,
		})
	})
}
