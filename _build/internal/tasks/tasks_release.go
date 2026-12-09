package tasks

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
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

// checkUpstreamSynced checks whether the local branch has unpushed commits relative to its upstream.
func checkUpstreamSynced(repoDir string) error {
	cmd := exec.Command("git", "rev-parse", "--verify", "@{u}")
	cmd.Dir = repoDir
	if err := cmd.Run(); err != nil {
		return nil
	}
	countCmd := exec.Command("git", "rev-list", "--count", "@{u}..HEAD")
	countCmd.Dir = repoDir
	out, err := countCmd.Output()
	if err != nil {
		return fmt.Errorf("failed to check upstream status: %w", err)
	}
	if strings.TrimSpace(string(out)) != "0" {
		return fmt.Errorf("branch has unpushed commits relative to upstream")
	}
	return nil
}

// ReleaseExists checks if the given git tag exists locally or on remote origin.
func ReleaseExists(repoDir string, tag string) bool {
	if repoDir == "" {
		repoDir = "."
	}
	// Best-effort tag fetch
	fetchCmd := exec.Command("git", "fetch", "--tags", "origin")
	fetchCmd.Dir = repoDir
	_ = fetchCmd.Run()

	// 1. Check local rev-parse
	revCmd := exec.Command("git", "rev-parse", "-q", "--verify", "refs/tags/"+tag+"^{commit}")
	revCmd.Dir = repoDir
	if err := revCmd.Run(); err == nil {
		return true
	}

	// 2. Check local tag list
	tagCmd := exec.Command("git", "tag", "-l")
	tagCmd.Dir = repoDir
	if out, err := tagCmd.Output(); err == nil {
		for _, line := range strings.Split(string(out), "\n") {
			if strings.TrimSpace(line) == tag {
				return true
			}
		}
	}

	// 3. Check remote tags
	lsCmd := exec.Command("git", "ls-remote", "--tags", "origin", "refs/tags/"+tag)
	lsCmd.Dir = repoDir
	if out, err := lsCmd.Output(); err == nil && len(strings.TrimSpace(string(out))) > 0 {
		return true
	}

	return false
}

// ReleaseNotExists returns an error if the tag already exists locally or remotely.
func ReleaseNotExists(repoDir string, tag string) error {
	if ReleaseExists(repoDir, tag) {
		return fmt.Errorf("release already exists: %s", tag)
	}
	return nil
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
	CodeIsClean(r, repoDir)
	if err := checkUpstreamSynced(repoDir); err != nil {
		return err
	}
	if err := ReleaseNotExists(repoDir, version); err != nil {
		return err
	}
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
	if ReleaseExists(repoDir, tag) {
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
	statusCmd := exec.Command("git", "status", "-s", comp)
	statusCmd.Dir = repoDir
	statusOut, _ := statusCmd.Output()
	if len(strings.TrimSpace(string(statusOut))) > 0 {
		addCmd := exec.Command("git", "add", comp)
		addCmd.Dir = repoDir
		if err := addCmd.Run(); err != nil {
			return fmt.Errorf("failed to git add %s: %w", comp, err)
		}

		commitCmd := exec.Command("git", "commit", "-m", fmt.Sprintf("release: %s", tag))
		commitCmd.Dir = repoDir
		if err := commitCmd.Run(); err != nil {
			return fmt.Errorf("failed to git commit %s: %w", comp, err)
		}
	}

	// Tag component
	tagCmd := exec.Command("git", "tag", tag)
	tagCmd.Dir = repoDir
	if err := tagCmd.Run(); err != nil {
		return fmt.Errorf("failed to git tag %s: %w", tag, err)
	}

	// Warm local Go module cache
	_ = exec.Command("go", "mod", "download", fmt.Sprintf("github.com/infinity6-ai/i6sdk/%s@%s", comp, version)).Run()
	return nil
}

// LocalReleaseRoot updates root go.mod, tidies under LocalGitEnv, commits, and tags root.
func LocalReleaseRoot(r *execllel.Runner, repoDir string, version string, dryRun bool) error {
	if repoDir == "" {
		repoDir = "."
	}
	if ReleaseExists(repoDir, version) {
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

	statusCmd := exec.Command("git", "status", "-s", "go.mod", "go.sum")
	statusCmd.Dir = repoDir
	statusOut, _ := statusCmd.Output()
	if len(strings.TrimSpace(string(statusOut))) > 0 {
		addCmd := exec.Command("git", "add", "go.mod", "go.sum")
		addCmd.Dir = repoDir
		_ = addCmd.Run()

		commitCmd := exec.Command("git", "commit", "-m", fmt.Sprintf("release: %s", version))
		commitCmd.Dir = repoDir
		if err := commitCmd.Run(); err != nil {
			return fmt.Errorf("failed to git commit root release: %w", err)
		}
	}

	tagCmd := exec.Command("git", "tag", version)
	tagCmd.Dir = repoDir
	if err := tagCmd.Run(); err != nil {
		return fmt.Errorf("failed to git tag root %s: %w", version, err)
	}

	return nil
}

// ReleasePush atomically pushes branch HEAD and all 16 tags (15 components + 1 root).
func ReleasePush(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}

	// 1. Push HEAD
	pushHead := exec.Command("git", "push", "origin", "HEAD")
	pushHead.Dir = repoDir
	if out, err := pushHead.CombinedOutput(); err != nil {
		return fmt.Errorf("failed to git push origin HEAD: %w (output: %s)", err, string(out))
	}

	// 2. Push all 16 tags in a single push
	var tags []string
	for _, comp := range comps.Names() {
		tags = append(tags, fmt.Sprintf("%s/%s", comp, version))
	}
	tags = append(tags, version)

	pushArgs := append([]string{"push", "origin"}, tags...)
	pushTags := exec.Command("git", pushArgs...)
	pushTags.Dir = repoDir
	if out, err := pushTags.CombinedOutput(); err != nil {
		return fmt.Errorf("failed to git push tags: %w (output: %s)", err, string(out))
	}

	return nil
}

// ReleaseDo executes a full atomic monorepo release end-to-end:
// Pre-flight checks, topological local release across all 15 components + root,
// conformance gate, atomic git push, multi-language bundling, and deployment to GitHub Pages.
func ReleaseDo(r *execllel.Runner, repoDir string, version string) error {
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

	// 2. Codegen across all components
	Codegen(r, repoDir)

	// 3. Topological release across all components
	for _, comp := range comps.Names() {
		if err := LocalReleaseComp(r, repoDir, comp, version, false); err != nil {
			return fmt.Errorf("failed releasing component %s: %w", comp, err)
		}
	}

	// 4. Root release
	if err := LocalReleaseRoot(r, repoDir, version, false); err != nil {
		return fmt.Errorf("failed releasing root: %w", err)
	}

	// 5. Conformance gate
	CheckConformance(r, repoDir)

	// 6. Atomic Git Push
	if err := ReleasePush(r, repoDir, version); err != nil {
		return fmt.Errorf("failed pushing release to origin: %w", err)
	}

	// 7. Multi-language bundling
	BundleDist(r, repoDir, version, false)

	// 8. Deploy to GitHub Pages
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
	remoteURLCmd := exec.Command("git", "remote", "get-url", "origin")
	remoteURLCmd.Dir = repoDir
	if out, err := remoteURLCmd.Output(); err == nil && len(strings.TrimSpace(string(out))) > 0 {
		remoteURL := strings.TrimSpace(string(out))
		tmpClone, err := os.MkdirTemp("", "i6sdk-ghpages-drop-*")
		if err == nil {
			defer os.RemoveAll(tmpClone)
			cloneCmd := exec.Command("git", "clone", "--depth", "1", "-b", "gh-pages", remoteURL, tmpClone)
			cloneCmd.Env = append(os.Environ(), "GIT_SSH_COMMAND=ssh")
			if err := cloneCmd.Run(); err == nil {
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
					gitExec := func(args ...string) error {
						cmd := exec.Command("git", args...)
						cmd.Dir = tmpClone
						cmd.Env = append(os.Environ(), "GIT_SSH_COMMAND=ssh")
						return cmd.Run()
					}
					_ = gitExec("add", "-A")
					_ = gitExec("commit", "-m", fmt.Sprintf("drop release: %s", version))
					_ = gitExec("push", "origin", "gh-pages")
				}
			}
		}
	}

	// 2. Delete local git tags
	for _, comp := range comps.Names() {
		_ = exec.Command("git", "-C", repoDir, "tag", "-d", fmt.Sprintf("%s/%s", comp, version)).Run()
	}
	_ = exec.Command("git", "-C", repoDir, "tag", "-d", version).Run()

	// 3. Delete remote tags on origin
	lsRemote := exec.Command("git", "-C", repoDir, "ls-remote", "--tags", "origin", "*"+version)
	lsRemote.Env = append(os.Environ(), "GIT_SSH_COMMAND=ssh")
	if out, err := lsRemote.Output(); err == nil {
		var remoteTags []string
		for _, line := range strings.Split(string(out), "\n") {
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
			delCmd := exec.Command("git", delArgs...)
			delCmd.Env = append(os.Environ(), "GIT_SSH_COMMAND=ssh")
			_ = delCmd.Run()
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
