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
	"strings"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/execllel/shs"
	"github.com/infinity6-ai/gox/godev/shgodev"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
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

func TestUnitTasksVersion(t *testing.T) {
	t.Parallel()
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
	t.Parallel()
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
				CheckUnit(r, "versionz")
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

	// Verify mirrored to dist/i6/v1.2.3 and dist/i6/latest
	require.FileExists(t, filepath.Join(tmpDir, "dist", "i6", "v1.2.3", "version.json"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "i6", "latest", "version.json"))
}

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

	// Copy package.json, tsconfig.json, and src/
	require.NoError(t, copyFile(filepath.Join(realSdkWeb, "package.json"), filepath.Join(tmpSdkWeb, "package.json")))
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

		// Verify dist/sdkweb/v0.0.99
		tagDir := filepath.Join(tmpDir, "dist", "sdkweb", "v0.0.99")
		require.FileExists(t, filepath.Join(tagDir, "i6sdkweb-0.0.99.tar.gz"))
		require.FileExists(t, filepath.Join(tagDir, "bundle", "i6sdkweb.js"))

		// Verify dist/sdkweb/latest
		latestDir := filepath.Join(tmpDir, "dist", "sdkweb", "latest")
		require.FileExists(t, filepath.Join(latestDir, "i6sdkweb-latest.tar.gz"))
		require.FileExists(t, filepath.Join(latestDir, "i6sdkweb-0.0.99.tar.gz"))
		require.FileExists(t, filepath.Join(latestDir, "bundle", "i6sdkweb.js"))
	})

	t.Run("BundleSdkWeb edge channel", func(t *testing.T) {
		require.NotPanics(t, func() {
			BundleSdkWeb(r, tmpDir, "v0.0.99", true)
		})

		edgeDir := filepath.Join(tmpDir, "dist", "sdkweb", "edge")
		require.FileExists(t, filepath.Join(edgeDir, "i6sdkweb-edge.tar.gz"))
		require.FileExists(t, filepath.Join(edgeDir, "bundle", "i6sdkweb.js"))
	})
}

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

	// Verify all 3 distributions exist in dist/
	require.FileExists(t, filepath.Join(tmpDir, "dist", "i6", "v0.9.9", "version.json"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "i6", "latest", "version.json"))

	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "v0.9.9", "mypkg-0.9.9-py3-none-any.whl"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkpy", "latest", "i6sdkpy-latest-py3-none-any.whl"))

	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "v0.9.9", "i6sdkweb-0.9.9.tar.gz"))
	require.FileExists(t, filepath.Join(tmpDir, "dist", "sdkweb", "latest", "i6sdkweb-latest.tar.gz"))
}

func TestUnitTasksDispatch(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	tmpDir := t.TempDir()
	for _, comp := range comps.Names() {
		require.NoError(t, os.MkdirAll(filepath.Join(tmpDir, comp), 0o755))
	}

	type testScenario struct {
		args    []string
		wantErr bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.wantErr {
			require.Panics(t, func() {
				Dispatch(r, tmpDir, s.args)
			})
			return
		}
		require.NotPanics(t, func() {
			Dispatch(r, tmpDir, s.args)
		})
	}

	t.Run("Dispatches pwd successfully across all components", func(t *testing.T) {
		check(t, testScenario{
			args: []string{"pwd"},
		})
	})

	t.Run("Empty args returns without error", func(t *testing.T) {
		check(t, testScenario{
			args: []string{},
		})
	})
}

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

func TestUnitTasksEdgeBranchCheck(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()

	runGit := func(args ...string) {
		res := execz.Cmd("git", args...).Dir(tmpDir).Run()
		require.True(t, res.IsSuccess(), res.StderrString())
	}

	runGit("init", "-q", "-b", "feature-xyz")
	runGit("config", "user.name", "Test")
	runGit("config", "user.email", "test@test.local")
	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "README.md"), []byte("# test\n"), 0o644))
	runGit("add", "README.md")
	runGit("commit", "-m", "init")

	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	err := ReleaseEdge(r, tmpDir)
	require.Error(t, err)
	require.Contains(t, err.Error(), "edge-release must be run from the 'main' branch")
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
