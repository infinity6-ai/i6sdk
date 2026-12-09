package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/execllel/shs/shsgit"
	"github.com/infinity6-ai/gox/godev/shgodev"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// checkNoPrivateDeps ensures that no public code or go.mod references private repos.
func checkNoPrivateDeps(repoDir string) error {
	var foundViolations []string
	err := filepath.Walk(repoDir, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if info.IsDir() {
			name := info.Name()
			if name == ".git" || name == "node_modules" || name == "dist" || name == ".gemini" || name == "_build" {
				return filepath.SkipDir
			}
			return nil
		}
		if strings.HasSuffix(path, ".go") || info.Name() == "go.mod" {
			data, err := os.ReadFile(path)
			if err != nil {
				return err
			}
			if strings.Contains(string(data), "go.code.infinity6.ai") {
				rel, _ := filepath.Rel(repoDir, path)
				foundViolations = append(foundViolations, rel)
			}
		}
		return nil
	})
	if err != nil {
		return fmt.Errorf("failed to scan for private dependencies: %w", err)
	}
	if len(foundViolations) > 0 {
		return fmt.Errorf("i6sdk cannot use private deps (go.code.infinity6.ai found in: %s)", strings.Join(foundViolations, ", "))
	}
	return nil
}

// tagExistsLocally checks if a git tag exists in the local repository.
func tagExistsLocally(repoDir, tag string) bool {
	res := execz.Cmd("git", "rev-parse", "-q", "--verify", "refs/tags/"+tag+"^{commit}").Dir(repoDir).Capture().Run()
	return res.IsSuccess()
}

// ReleaseExists checks whether a Git release tag exists locally or on remote origin via execllel shsgit.
// If notFlag is true, it verifies that the tag does NOT exist.
func ReleaseExists(r *execllel.Runner, repoDir string, version string, notFlag bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	var args []string
	if notFlag {
		args = append(args, "--not")
	}
	args = append(args, version)

	r.Push(shsgit.TagExists.Command(append([]string{"id:check-tag"}, args...)...).
		WithDir(repoDir).
		WithEnv("GIT_SSH_COMMAND=ssh")).MustWait()
}

// ReleaseCheck runs all pre-flight release validations: clean working tree, synced upstream,
// no private dependencies, and verification that the version tag does not already exist.
func ReleaseCheck(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	if err := checkNoPrivateDeps(repoDir); err != nil {
		return err
	}
	shsgit.PorcelainCheck.Cmd(r, "id:check-clean", "-C", repoDir).MustWait()
	shsgit.UpstreamCheck.Cmd(r, "id:check-upstream", "-C", repoDir).MustWait()
	ReleaseExists(r, repoDir, version, true)
	return nil
}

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

	// Tidy under LocalGitEnv
	env := LocalGitEnv(repoDir)
	r.Push(r.Command("id:local-release:tidy:"+comp, "go", "mod", "tidy").WithDir(compDir).WithEnv(env...)).MustWait()

	// Run tests
	CheckUnit(r, compDir)
	if comps.HasWebTest(comp) {
		CheckWeb(r, compDir)
	}
	if comps.HasTestScript(repoDir, comp) {
		CheckScript(r, compDir)
	}

	if dryRun {
		return nil
	}

	// Check if changes exist in component
	statusRes := execz.Cmd("git", "status", "-s", comp).Dir(repoDir).CaptureStdoutOnly().Run()
	if len(strings.TrimSpace(statusRes.StdoutString())) > 0 {
		execz.Cmd("git", "add", comp).Dir(repoDir).Run().Success()
		execz.Cmd("git", "commit", "-m", fmt.Sprintf("release: %s", tag)).Dir(repoDir).Run().Success()
	}

	// Tag component
	execz.Cmd("git", "tag", tag).Dir(repoDir).Run().Success()

	// Warm local Go module cache
	execz.Cmd("go", "mod", "download", fmt.Sprintf("github.com/infinity6-ai/i6sdk/%s@%s", comp, version)).Run()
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

// ReleasePush atomically pushes branch HEAD and all 16 tags (15 components + 1 root).
func ReleasePush(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}

	// 1. Push HEAD
	r.Push(r.Command("id:release:push-head", "git", "push", "origin", "HEAD").
		WithDir(repoDir).
		WithEnv("GIT_SSH_COMMAND=ssh")).MustWait()

	// 2. Push all 16 tags in a single push
	var tags []string
	for _, comp := range comps.Names() {
		tags = append(tags, fmt.Sprintf("%s/%s", comp, version))
	}
	tags = append(tags, version)

	pushArgs := append([]string{"git", "push", "origin"}, tags...)
	r.Push(r.Command("id:release:push-tags", pushArgs...).
		WithDir(repoDir).
		WithEnv("GIT_SSH_COMMAND=ssh")).MustWait()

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

// ReleaseDoFinish completes the atomic release publication after local release succeeds:
// runs the conformance gate, atomically pushes HEAD and all 16 tags to origin,
// builds multi-platform distribution packages, and publishes to GitHub Pages.
func ReleaseDoFinish(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	// 1. Conformance gate
	CheckConformance(r, repoDir)

	// 2. Atomic Git Push
	if err := ReleasePush(r, repoDir, version); err != nil {
		return fmt.Errorf("failed pushing release to origin: %w", err)
	}

	// 3. Multi-language bundling
	BundleDist(r, repoDir, version, false)

	// 4. Deploy to GitHub Pages
	opts := ghpages.Options{
		RootDir:  repoDir,
		Version:  version,
		Channels: []string{version, "latest"},
	}
	if err := ghpages.Publish(opts); err != nil {
		return fmt.Errorf("failed publishing release to gh-pages: %w", err)
	}

	return nil
}

// ReleaseDo executes a full atomic monorepo release end-to-end:
// Hardened local release (pre-flight checks, codegen, post-codegen cleanliness gate,
// component & root tagging), conformance gate, atomic git push, multi-language bundling,
// and deployment to GitHub Pages.
func ReleaseDo(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	// 1. Hardened local release
	if err := ReleaseLocal(r, repoDir, version, false); err != nil {
		return err
	}

	// 2. Finish publication
	return ReleaseDoFinish(r, repoDir, version)
}

// ReleaseDrop removes all artifacts for the given version:
// Cleans up tagged folders from the gh-pages branch, deletes local tags,
// deletes remote tags on origin, and cleans the local Go module cache.
func ReleaseDrop(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}
	if !strings.HasPrefix(version, "v") {
		version = "v" + version
	}

	// 1. Clean gh-pages branch
	remoteURLRes := execz.Cmd("git", "remote", "get-url", "origin").Dir(repoDir).CaptureStdoutOnly().Run()
	if remoteURLRes.IsSuccess() && len(strings.TrimSpace(remoteURLRes.StdoutString())) > 0 {
		remoteURL := strings.TrimSpace(remoteURLRes.StdoutString())
		tmpClone, err := os.MkdirTemp("", "i6sdk-ghpages-drop-*")
		if err == nil {
			defer os.RemoveAll(tmpClone)
			cloneRes := execz.Cmd("git", "clone", "--depth", "1", "-b", "gh-pages", remoteURL, tmpClone).Env("GIT_SSH_COMMAND", "ssh").Run()
			if cloneRes.IsSuccess() {
				changed := false
				verNoV := strings.TrimPrefix(version, "v")

				dirsToClean := []string{
					filepath.Join(tmpClone, "release", "sdkweb", version),
					filepath.Join(tmpClone, "release", "sdkweb", verNoV),
					filepath.Join(tmpClone, "release", "sdkpy", version),
					filepath.Join(tmpClone, "release", "sdkpy", verNoV),
					filepath.Join(tmpClone, "release", "i6", version),
					filepath.Join(tmpClone, "release", "i6", verNoV),
				}
				for _, dir := range dirsToClean {
					if _, err := os.Stat(dir); err == nil {
						_ = os.RemoveAll(dir)
						changed = true
					}
				}

				if changed {
					_ = ghpages.GenerateIndexes(tmpClone, repoDir)
					execz.Cmd("git", "add", "-A").Dir(tmpClone).Env("GIT_SSH_COMMAND", "ssh").Run()
					execz.Cmd("git", "commit", "-m", fmt.Sprintf("drop release: %s", version)).Dir(tmpClone).Env("GIT_SSH_COMMAND", "ssh").Run()
					execz.Cmd("git", "push", "origin", "gh-pages").Dir(tmpClone).Env("GIT_SSH_COMMAND", "ssh").Run()
				}
			}
		}
	}

	// 2. Delete local git tags
	for _, comp := range comps.Names() {
		execz.Cmd("git", "-C", repoDir, "tag", "-d", fmt.Sprintf("%s/%s", comp, version)).Run()
	}
	execz.Cmd("git", "-C", repoDir, "tag", "-d", version).Run()

	// 3. Delete remote tags on origin
	lsRes := execz.Cmd("git", "-C", repoDir, "ls-remote", "--tags", "origin", "*"+version).Env("GIT_SSH_COMMAND", "ssh").CaptureStdoutOnly().Run()
	if lsRes.IsSuccess() {
		var remoteTags []string
		for _, line := range strings.Split(lsRes.StdoutString(), "\n") {
			parts := strings.Fields(line)
			if len(parts) == 2 {
				ref := strings.TrimPrefix(parts[1], "refs/tags/")
				if !strings.HasSuffix(ref, "^{}") && len(ref) > 0 {
					remoteTags = append(remoteTags, ref)
				}
			}
		}
		if len(remoteTags) > 0 {
			delArgs := append([]string{"-C", repoDir, "push", "origin", "--delete"}, remoteTags...)
			execz.Cmd("git", delArgs...).Env("GIT_SSH_COMMAND", "ssh").Run()
		}
	}

	// 4. Clean local Go module cache
	gopath := os.Getenv("GOPATH")
	if gopath == "" {
		home, _ := os.UserHomeDir()
		gopath = filepath.Join(home, "go")
	}

	baseDl := filepath.Join(gopath, "pkg", "mod", "cache", "download", "github.com", "infinity6-ai", "i6sdk")
	if _, err := os.Stat(baseDl); err == nil {
		_ = filepath.Walk(baseDl, func(path string, info os.FileInfo, err error) error {
			if err == nil && !info.IsDir() && strings.Contains(info.Name(), version) {
				_ = os.Chmod(path, 0o644)
				_ = os.Remove(path)
			}
			return nil
		})
	}

	baseMod := filepath.Join(gopath, "pkg", "mod", "github.com", "infinity6-ai", "i6sdk")
	if entries, err := os.ReadDir(baseMod); err == nil {
		for _, entry := range entries {
			if entry.IsDir() && strings.Contains(entry.Name(), "@"+version) {
				modDir := filepath.Join(baseMod, entry.Name())
				_ = filepath.Walk(modDir, func(path string, info os.FileInfo, err error) error {
					if err == nil {
						_ = os.Chmod(path, 0o755)
					}
					return nil
				})
				_ = os.RemoveAll(modDir)
			}
		}
	}

	return nil
}
