package tasks

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/shs"
	"github.com/infinity6-ai/gox/godev/shgodev"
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
	ctx := context.Background()
	tmpDir := t.TempDir()

	runGit := func(args ...string) {
		cmd := exec.Command("git", args...)
		cmd.Dir = tmpDir
		out, err := cmd.CombinedOutput()
		require.NoError(t, err, string(out))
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

func TestUnitTasksVersion(t *testing.T) {
	tmpDir := t.TempDir()
	verDir := filepath.Join(tmpDir, "versionz", "version")
	require.NoError(t, os.MkdirAll(verDir, 0o755))

	versionFile := filepath.Join(verDir, "version.go")
	initialContent := `package version

func Version() string {
	return "v0.0.42"
}
`
	require.NoError(t, os.WriteFile(versionFile, []byte(initialContent), 0o644))

	type testScenario struct {
		wantCurrent   string
		wantIncrement string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cur := Version(tmpDir)
		require.Equal(t, s.wantCurrent, cur)

		inc := VersionInc(tmpDir)
		require.Equal(t, s.wantIncrement, inc)

		after := Version(tmpDir)
		require.Equal(t, s.wantIncrement, after)
	}

	t.Run("Reads and increments version correctly", func(t *testing.T) {
		check(t, testScenario{
			wantCurrent:   "v0.0.42",
			wantIncrement: "v0.0.43",
		})
	})
}

func TestUnitTasksWorkInit(t *testing.T) {
	ctx := context.Background()
	tmpDir := t.TempDir()

	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "go.mod"), []byte("module example.com/root\n\ngo 1.22\n"), 0o644))
	for _, mod := range []string{"mod1", "mod2"} {
		dir := filepath.Join(tmpDir, mod)
		require.NoError(t, os.MkdirAll(dir, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(dir, "go.mod"), []byte("module example.com/"+mod+"\n\ngo 1.22\n"), 0o644))
	}

	type testScenario struct {
		components []string
		wantInWork []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		r := execllel.New(ctx, execllel.Options{
			SuppressLifecycleLog: true,
		})
		defer func() {
			_ = r.Close()
		}()

		require.NotPanics(t, func() {
			WorkInit(r, tmpDir, s.components...)
		})

		content, err := os.ReadFile(filepath.Join(tmpDir, "go.work"))
		require.NoError(t, err)

		workStr := string(content)
		for _, want := range s.wantInWork {
			require.True(t, strings.Contains(workStr, want), "expected %s in go.work", want)
		}
	}

	t.Run("Initializes go.work with provided components", func(t *testing.T) {
		check(t, testScenario{
			components: []string{"mod1", "mod2"},
			wantInWork: []string{".", "./mod1", "./mod2"},
		})
	})
}

func TestUnitTasksShgodev(t *testing.T) {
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

