package tasks

import (
	"encoding/json"
	"fmt"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/execllel/shs/shsgit"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// getGitBranch returns the current active branch name.
func getGitBranch(repoDir string) (string, error) {
	res := execz.Cmd("git", "rev-parse", "--abbrev-ref", "HEAD").Dir(repoDir).CaptureStdoutOnly().Run()
	if !res.IsSuccess() {
		return "", fmt.Errorf("failed to get current git branch: %w", res.Err)
	}
	return strings.TrimSpace(res.StdoutString()), nil
}

// checkRemoteEdgeVersion checks if currentVersion has already been released to the edge channel.
func checkRemoteEdgeVersion(currentVersion string) error {
	client := &http.Client{Timeout: 3 * time.Second}
	resp, err := client.Get("https://github.com/infinity6-ai/i6sdk/releases/download/edge/version.json")
	if err != nil || resp.StatusCode != http.StatusOK {
		return nil
	}
	defer resp.Body.Close()

	var manifest struct {
		Version string `json:"version"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&manifest); err != nil {
		return nil
	}

	if manifest.Version == currentVersion && currentVersion != "" {
		return fmt.Errorf("version %s has already been released to the edge channel! Please increment version first", currentVersion)
	}
	return nil
}

// ReleaseEdge executes the full edge pre-release workflow:
// Verifies on main branch, clean tree, synced upstream, builds edge bundles,
// deploys to gh-pages on edge channel, and fast-forwards/pushes main:next to origin.
func ReleaseEdge(r *execllel.Runner, repoDir string) error {
	if repoDir == "" {
		repoDir = "."
	}

	// 1. Verify main branch
	branch, err := getGitBranch(repoDir)
	if err != nil {
		return err
	}
	if branch != "main" {
		return fmt.Errorf("edge-release must be run from the 'main' branch (current: %s)", branch)
	}

	// 2. Pre-flight checks
	if err := checkNoPrivateDeps(repoDir); err != nil {
		return err
	}
	CodeIsClean(r, repoDir)
	shsgit.UpstreamCheck.Cmd(r, "id:check-upstream", "-C", repoDir).MustWait()

	currentVersion := versioninc.MustCurrentVersion(repoDir)
	if err := checkRemoteEdgeVersion(currentVersion); err != nil {
		return err
	}

	// 3. Run test suites across all components
	for _, comp := range comps.Names() {
		compDir := filepath.Join(repoDir, comp)
		r.Push(r.Command("id:unit:"+comp, "go", "test", "-run", "^TestUnit.*$", "./...").WithDir(compDir))
	}
	r.Push(r.Command("id:test:root", "go", "test", "./_build/internal/...").WithDir(repoDir))
	r.MustWait()

	CheckConformance(r, repoDir)
	CheckWeb(r, filepath.Join(repoDir, "sdkweb"))

	// 4. Build edge distributions
	BundleDist(r, repoDir, currentVersion, true)

	// 5. Deploy edge channel to GitHub Pages (sdkweb edge CDN)
	opts := ghpages.Options{
		RootDir:  repoDir,
		Version:  currentVersion,
		Channels: []string{"edge"},
	}
	if err := ghpages.Publish(opts); err != nil {
		return fmt.Errorf("failed deploying edge artifacts to gh-pages: %w", err)
	}

	// 6. Deploy edge channel to GitHub Releases (eternal pre-release)
	if err := ReleaseGithubEdge(r, repoDir); err != nil {
		return fmt.Errorf("failed deploying edge artifacts to GitHub Release: %w", err)
	}

	// 7. Fast-forward local and remote 'next' branch to match 'main'
	if execz.Cmd("git", "show-ref", "--verify", "--quiet", "refs/heads/next").Dir(repoDir).Run().IsSuccess() {
		branchRes := execz.Cmd("git", "branch", "-f", "next", "main").Dir(repoDir).Capture().Run()
		if !branchRes.IsSuccess() {
			return fmt.Errorf("failed fast-forwarding local next branch: %w (output: %s)", branchRes.Err, branchRes.StdoutString()+" "+branchRes.StderrString())
		}
	}

	r.Push(r.Command("id:edge:push-next", "git", "push", "origin", "main:next").
		WithDir(repoDir).
		WithEnv("GIT_SSH_COMMAND=ssh")).MustWait()

	return nil
}
