package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// ReleasePush atomically pushes branch HEAD and all 15 tags (14 components + 1 root).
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

	// 3. Multi-language bundling (latest)
	BundleDist(r, repoDir, version, false)

	// 4. Create / Upload GitHub Release with versioned assets
	if err := ReleaseGithub(r, repoDir, version); err != nil {
		return fmt.Errorf("failed publishing GitHub Release %s: %w", version, err)
	}

	// 5. Multi-language bundling (edge)
	currentCommit := getGitCommit(repoDir)
	edgeVersion := fmt.Sprintf("%s-edge.%s", version, currentCommit)
	if currentCommit == "" || currentCommit == "unknown" {
		edgeVersion = fmt.Sprintf("%s-edge", version)
	}
	BundleDist(r, repoDir, edgeVersion, true)

	// 6. Deploy rolling channels (latest and edge) to GitHub Pages
	opts := ghpages.Options{
		RootDir:  repoDir,
		Version:  version,
		Channels: []string{"latest", "edge"},
	}
	if err := ghpages.Publish(opts); err != nil {
		return fmt.Errorf("failed publishing release to gh-pages: %w", err)
	}

	// 7. Update eternal 'edge' GitHub Pre-release
	if err := ReleaseGithubEdge(r, repoDir); err != nil {
		return fmt.Errorf("failed updating GitHub Release edge: %w", err)
	}

	// 8. Fast-forward local and remote 'next' branch to match 'main'
	if execz.Cmd("git", "show-ref", "--verify", "--quiet", "refs/heads/next").Dir(repoDir).Run().IsSuccess() {
		branchRes := execz.Cmd("git", "branch", "-f", "next", "main").Dir(repoDir).Capture().Run()
		if !branchRes.IsSuccess() {
			return fmt.Errorf("failed fast-forwarding local next branch: %w (output: %s)", branchRes.Err, branchRes.StdoutString()+" "+branchRes.StderrString())
		}
	}

	r.Push(r.Command("id:release:push-next", "git", "push", "origin", "main:next").
		WithDir(repoDir).
		WithEnv("GIT_SSH_COMMAND=ssh")).MustWait()

	return nil
}

// CollectReleaseAssets gathers all built distribution files for a versioned GitHub Release.
func CollectReleaseAssets(repoDir string) []string {
	var assets []string

	// 1. i6 CLI binaries and metadata
	cliDist := filepath.Join(repoDir, "i6cli", "dist")
	if entries, err := os.ReadDir(cliDist); err == nil {
		for _, e := range entries {
			if !e.IsDir() {
				assets = append(assets, filepath.Join(cliDist, e.Name()))
			}
		}
	}

	// 2. Python wheels and sdist
	pyDist := filepath.Join(repoDir, "sdkpy", "dist")
	if entries, err := os.ReadDir(pyDist); err == nil {
		for _, e := range entries {
			if !e.IsDir() && (strings.HasSuffix(e.Name(), ".whl") || strings.HasSuffix(e.Name(), ".tar.gz")) {
				assets = append(assets, filepath.Join(pyDist, e.Name()))
			}
		}
	}

	// 3. Web tarball and core bundles
	webDist := filepath.Join(repoDir, "sdkweb", "dist")
	if entries, err := os.ReadDir(webDist); err == nil {
		for _, e := range entries {
			if !e.IsDir() && strings.HasSuffix(e.Name(), ".tar.gz") {
				assets = append(assets, filepath.Join(webDist, e.Name()))
			}
		}
	}
	webBundle := filepath.Join(webDist, "bundle")
	if entries, err := os.ReadDir(webBundle); err == nil {
		for _, e := range entries {
			if !e.IsDir() {
				assets = append(assets, filepath.Join(webBundle, e.Name()))
			}
		}
	}

	// 4. Documentation tarball
	docsDist := filepath.Join(repoDir, "sdkdocs", "dist")
	if entries, err := os.ReadDir(docsDist); err == nil {
		for _, e := range entries {
			if !e.IsDir() && strings.HasSuffix(e.Name(), ".tar.gz") {
				assets = append(assets, filepath.Join(docsDist, e.Name()))
			}
		}
	}

	return assets
}

// ReleaseGithub creates or updates a GitHub Release for the given version and uploads distribution assets.
func ReleaseGithub(r *execllel.Runner, repoDir string, version string) error {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	assets := CollectReleaseAssets(repoDir)
	if len(assets) == 0 {
		return fmt.Errorf("no release assets found in %s to publish to GitHub Release %s", repoDir, version)
	}

	// Check if release already exists using `gh release view`
	viewRes := execz.Cmd("gh", "release", "view", version).Dir(repoDir).Capture().Run()
	if !viewRes.IsSuccess() {
		// Create new release with title, notes, and asset files
		args := []string{"release", "create", version, "--title", version, "--generate-notes"}
		args = append(args, assets...)
		res := execz.Cmd("gh", args...).Dir(repoDir).Capture().Run()
		if !res.IsSuccess() {
			return fmt.Errorf("gh release create %s failed: %w (output: %s)", version, res.Err, res.StdoutString()+" "+res.StderrString())
		}
		fmt.Printf("==> Successfully created GitHub Release %s with %d asset(s)\n", version, len(assets))
		return nil
	}

	// Release already exists: upload assets with --clobber
	uploadArgs := append([]string{"release", "upload", version, "--clobber"}, assets...)
	res := execz.Cmd("gh", uploadArgs...).Dir(repoDir).Capture().Run()
	if !res.IsSuccess() {
		return fmt.Errorf("gh release upload %s failed: %w (output: %s)", version, res.Err, res.StdoutString()+" "+res.StderrString())
	}
	fmt.Printf("==> Successfully uploaded %d asset(s) to GitHub Release %s\n", len(assets), version)
	return nil
}

// ReleaseGithubEdge creates or updates the eternal "edge" GitHub Pre-release with edge distribution assets.
func ReleaseGithubEdge(r *execllel.Runner, repoDir string) error {
	if repoDir == "" {
		repoDir = "."
	}

	assets := CollectReleaseAssets(repoDir)
	if len(assets) == 0 {
		return fmt.Errorf("no release assets found in %s to publish to GitHub Release edge", repoDir)
	}

	viewRes := execz.Cmd("gh", "release", "view", "edge").Dir(repoDir).Capture().Run()
	if !viewRes.IsSuccess() {
		args := []string{"release", "create", "edge", "--title", "edge", "--notes", "Continuous development build from main", "--prerelease", "--target", "main"}
		args = append(args, assets...)
		res := execz.Cmd("gh", args...).Dir(repoDir).Capture().Run()
		if !res.IsSuccess() {
			return fmt.Errorf("gh release create edge failed: %w (output: %s)", res.Err, res.StdoutString()+" "+res.StderrString())
		}
		fmt.Printf("==> Successfully created GitHub Pre-release edge with %d asset(s)\n", len(assets))
		return nil
	}

	// Release already exists: update notes and upload assets with --clobber
	editRes := execz.Cmd("gh", "release", "edit", "edge", "--notes", fmt.Sprintf("Continuous development build from main (%s)", time.Now().UTC().Format(time.RFC3339))).Dir(repoDir).Capture().Run()
	if !editRes.IsSuccess() {
		return fmt.Errorf("gh release edit edge failed: %w (output: %s)", editRes.Err, editRes.StdoutString()+" "+editRes.StderrString())
	}

	uploadArgs := append([]string{"release", "upload", "edge", "--clobber"}, assets...)
	res := execz.Cmd("gh", uploadArgs...).Dir(repoDir).Capture().Run()
	if !res.IsSuccess() {
		return fmt.Errorf("gh release upload edge failed: %w (output: %s)", res.Err, res.StdoutString()+" "+res.StderrString())
	}
	fmt.Printf("==> Successfully uploaded %d asset(s) to GitHub Pre-release edge\n", len(assets))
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
