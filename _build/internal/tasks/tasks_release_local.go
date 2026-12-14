package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/gox/godev/shgodev"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

var gitReleaseMutex sync.Mutex

// LocalReleaseComp performs a local release for a specific component in DAG order.
// Sets dependencies, tidies under LocalGitEnv, executes tests, commits changes, and tags locally.
func LocalReleaseComp(r *execllel.Runner, repoDir string, comp string, version string, dryRun bool) error {
	if repoDir == "" {
		repoDir = "."
	}
	if comp == "root" {
		return LocalReleaseRoot(r, repoDir, version, dryRun)
	}

	_, ok := comps.Find(comp)
	if !ok {
		return fmt.Errorf("unknown component: %s", comp)
	}

	tag := fmt.Sprintf("%s/%s", comp, version)
	if tagExistsLocally(repoDir, tag) {
		return nil
	}

	compDir := filepath.Join(repoDir, comp)
	goModPath := filepath.Join(compDir, "go.mod")

	// Update dependencies using shgodev
	if _, err := os.Stat(goModPath); err == nil {
		setVerCmd := shgodev.Godev.Cmd(r,
			"gomod", "dep", "set-version",
			"--prefix", "github.com/infinity6-ai/i6sdk",
			"--target-version", version,
			"-i", goModPath,
		)
		if err := setVerCmd.Wait(); err != nil {
			return fmt.Errorf("failed setting dependency versions in %s: %w", comp, err)
		}
	}

	// Update non-Go manifest versions (e.g. pyproject.toml, package.json)
	if err := SetCompManifestVersion(compDir, comp, version); err != nil {
		return fmt.Errorf("failed updating manifest version for %s: %w", comp, err)
	}

	// Tidy under LocalGitEnv
	env := LocalGitEnv(repoDir)
	r.Push(r.Command("id:local-release:tidy:"+comp, "go", "mod", "tidy").WithDir(compDir).WithEnv(env...)).MustWait()

	// Run tests
	CheckUnit(r, compDir, env...)
	if comps.HasWebTest(comp) {
		CheckWeb(r, compDir, env...)
	}
	if comps.HasTestScript(repoDir, comp) {
		CheckScript(r, compDir, env...)
	}

	if dryRun {
		return nil
	}

	gitReleaseMutex.Lock()
	defer gitReleaseMutex.Unlock()

	// Check if changes exist in component
	statusRes := execz.Cmd("git", "status", "-s", comp).Dir(repoDir).CaptureStdoutOnly().Run()
	if len(strings.TrimSpace(statusRes.StdoutString())) > 0 {
		execz.Cmd("git", "add", comp).Dir(repoDir).Run().Success()
		execz.Cmd("git", "commit", "-m", fmt.Sprintf("release: %s", tag)).Dir(repoDir).Run().Success()
	}

	// Tag component
	execz.Cmd("git", "tag", tag).Dir(repoDir).Run().Success()

	// Warm local Go module cache
	r.Push(r.Command("id:local-release:warm:"+comp, "go", "mod", "download", fmt.Sprintf("github.com/infinity6-ai/i6sdk/%s@%s", comp, version)).WithDir(repoDir).WithEnv(env...)).MustWait()
	return nil
}

// SetCompManifestVersion updates manifest files (e.g. pyproject.toml, package.json) for components that use them.
func SetCompManifestVersion(compDir string, comp string, version string) error {
	rawVer := strings.TrimPrefix(version, "v")
	switch comp {
	case "sdkpy":
		pyprojectPath := filepath.Join(compDir, "pyproject.toml")
		if _, err := os.Stat(pyprojectPath); err == nil {
			if err := SetPyprojectVersion(pyprojectPath, rawVer); err != nil {
				return fmt.Errorf("failed setting sdkpy pyproject.toml version to %s: %w", rawVer, err)
			}
		}
	case "sdkweb":
		pkgJsonPath := filepath.Join(compDir, "package.json")
		if _, err := os.Stat(pkgJsonPath); err == nil {
			if err := SetPackageJsonVersion(pkgJsonPath, rawVer); err != nil {
				return fmt.Errorf("failed setting sdkweb package.json version to %s: %w", rawVer, err)
			}
		}
	}
	return nil
}

// LocalReleaseRoot updates root go.mod, tidies under LocalGitEnv, commits, and tags root.
func LocalReleaseRoot(r *execllel.Runner, repoDir string, version string, dryRun bool) error {
	if repoDir == "" {
		repoDir = "."
	}
	if tagExistsLocally(repoDir, version) {
		return nil
	}

	rootGoMod := filepath.Join(repoDir, "go.mod")
	setVerCmd := shgodev.Godev.Cmd(r,
		"gomod", "dep", "set-version",
		"--prefix", "github.com/infinity6-ai/i6sdk",
		"--target-version", version,
		"-i", rootGoMod,
	)
	if err := setVerCmd.Wait(); err != nil {
		return fmt.Errorf("failed setting root dependency versions: %w", err)
	}

	env := LocalGitEnv(repoDir)
	r.Push(r.Command("id:local-release:tidy:root", "go", "mod", "tidy").WithDir(repoDir).WithEnv(env...)).MustWait()

	if dryRun {
		return nil
	}

	statusRes := execz.Cmd("git", "status", "-s", "go.mod", "go.sum").Dir(repoDir).CaptureStdoutOnly().Run()
	if len(strings.TrimSpace(statusRes.StdoutString())) > 0 {
		execz.Cmd("git", "add", "go.mod", "go.sum").Dir(repoDir).Run().Success()
		execz.Cmd("git", "commit", "-m", fmt.Sprintf("release: %s", version)).Dir(repoDir).Run().Success()
	}

	execz.Cmd("git", "tag", version).Dir(repoDir).Run().Success()
	return nil
}

// ReleaseCodegenClean runs topological code generation across all components and asserts
// that the Git working copy remains completely clean (zero uncommitted/untracked changes).
func ReleaseCodegenClean(r *execllel.Runner, repoDir string) error {
	if repoDir == "" {
		repoDir = "."
	}
	Codegen(r, ".", repoDir)

	statusRes := execz.Cmd("git", "status", "--porcelain").Dir(repoDir).CaptureStdoutOnly().Run()
	if statusRes.Err != nil {
		return fmt.Errorf("failed checking git status after codegen: %w", statusRes.Err)
	}
	if out := strings.TrimSpace(statusRes.StdoutString()); len(out) > 0 {
		return fmt.Errorf("release halted: codegen produced uncommitted changes:\n%s\nAll generated code must be reviewed, tested, and committed before running release", out)
	}
	return nil
}

// ReleaseLocal executes the complete local release lifecycle offline:
// 1. Pre-flight check (clean working tree, synced upstream, tag check, no private deps).
// 2. Topological Codegen across all 15 components.
// 3. Post-codegen cleanliness gate (asserts working tree did not change).
// 4. Topological local release across all 15 components (updates go.mod deps, tests, commits, and tags).
// 5. Root release (updates root go.mod, tidies under LocalGitEnv, commits, and tags root).
func ReleaseLocal(r *execllel.Runner, repoDir string, version string, dryRun bool) error {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	// 1. Pre-flight check
	if err := ReleaseCheck(r, repoDir, version); err != nil {
		return fmt.Errorf("release pre-flight check failed: %w", err)
	}

	// 2 & 3. Topological Codegen + post-codegen cleanliness gate
	if err := ReleaseCodegenClean(r, repoDir); err != nil {
		return err
	}

	// 4. Topological release across all components
	for _, comp := range comps.Names() {
		if err := LocalReleaseComp(r, repoDir, comp, version, dryRun); err != nil {
			return fmt.Errorf("failed releasing component %s: %w", comp, err)
		}
	}

	// 5. Root release
	if err := LocalReleaseRoot(r, repoDir, version, dryRun); err != nil {
		return fmt.Errorf("failed releasing root: %w", err)
	}

	return nil
}
