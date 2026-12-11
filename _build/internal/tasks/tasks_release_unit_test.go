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

func TestUnitTasksCollectReleaseAssets(t *testing.T) {
	t.Parallel()
	type testScenario struct {
		name      string
		wantCount int
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir := t.TempDir()

		cliDist := filepath.Join(tmpDir, "i6cli", "dist")
		require.NoError(t, os.MkdirAll(cliDist, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(cliDist, "i6-linux-amd64.tar.gz"), []byte("bin"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(cliDist, "version.json"), []byte("{}"), 0o644))

		pyDist := filepath.Join(tmpDir, "sdkpy", "dist")
		require.NoError(t, os.MkdirAll(pyDist, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(pyDist, "i6sdkpy-0.1.0-py3-none-any.whl"), []byte("whl"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(pyDist, "i6sdkpy-0.1.0.tar.gz"), []byte("sdist"), 0o644))

		webDist := filepath.Join(tmpDir, "sdkweb", "dist")
		require.NoError(t, os.MkdirAll(filepath.Join(webDist, "bundle"), 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(webDist, "i6sdkweb-0.1.0.tar.gz"), []byte("tar"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(webDist, "bundle", "i6sdkweb.js"), []byte("js"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(webDist, "bundle", "i6sdkweb.min.js"), []byte("minjs"), 0o644))

		docsDist := filepath.Join(tmpDir, "sdkdocs", "dist")
		require.NoError(t, os.MkdirAll(docsDist, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(docsDist, "i6sdkdocs-0.1.0.tar.gz"), []byte("tar"), 0o644))

		assets := CollectReleaseAssets(tmpDir)
		require.Len(t, assets, s.wantCount)
	}

	t.Run("Collects all distribution assets across i6cli, sdkpy, sdkweb, and sdkdocs", func(t *testing.T) {
		check(t, testScenario{
			name:      "all-assets",
			wantCount: 8, // 2 CLI + 2 Python + 3 Web + 1 Docs
		})
	})
}

func TestUnitTasksReleaseGithub(t *testing.T) {
	t.Parallel()
	type testScenario struct {
		hasAssets bool
		wantErr   bool
		errMsg    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		ctx := context.Background()
		r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
		defer func() { _ = r.Close() }()

		tmpDir := t.TempDir()

		if s.hasAssets {
			cliDist := filepath.Join(tmpDir, "i6cli", "dist")
			require.NoError(t, os.MkdirAll(cliDist, 0o755))
			require.NoError(t, os.WriteFile(filepath.Join(cliDist, "version.json"), []byte("{}"), 0o644))
		}

		err := ReleaseGithub(r, tmpDir, "v9.9.9")
		if s.wantErr {
			require.Error(t, err)
			if s.errMsg != "" {
				require.Contains(t, err.Error(), s.errMsg)
			}
			return
		}
		require.NoError(t, err)
	}

	t.Run("Fails when no release assets exist", func(t *testing.T) {
		check(t, testScenario{
			hasAssets: false,
			wantErr:   true,
			errMsg:    "no release assets found",
		})
	})
}
