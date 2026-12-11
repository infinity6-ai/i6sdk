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

// RemoteEdgeManifestURL is the public endpoint for the edge channel manifest.
const RemoteEdgeManifestURL = "https://github.com/infinity6-ai/i6sdk/releases/download/edge/version.json"

// checkRemoteEdgeCommitWithURL checks if currentCommit has already been released to the edge channel given a manifest URL.
func checkRemoteEdgeCommitWithURL(manifestURL string, currentCommit string) error {
	if currentCommit == "" || currentCommit == "unknown" {
		return nil
	}
	client := &http.Client{Timeout: 3 * time.Second}
	resp, err := client.Get(manifestURL)
	if err != nil || resp.StatusCode != http.StatusOK {
		return nil
	}
	defer resp.Body.Close()

	var manifest struct {
		Commit  string `json:"commit"`
		Version string `json:"version"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&manifest); err != nil {
		return nil
	}

	remoteCommit := strings.TrimSpace(manifest.Commit)
	if remoteCommit != "" {
		if remoteCommit == currentCommit || strings.HasPrefix(currentCommit, remoteCommit) || strings.HasPrefix(remoteCommit, currentCommit) {
			return fmt.Errorf("commit %s has already been released to the edge channel! No new changes to release", currentCommit)
		}
	}
	return nil
}

// checkRemoteEdgeCommit checks if currentCommit has already been released to the edge channel.
func checkRemoteEdgeCommit(currentCommit string) error {
	return checkRemoteEdgeCommitWithURL(RemoteEdgeManifestURL, currentCommit)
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

	currentCommit := getGitCommit(repoDir)
	if err := checkRemoteEdgeCommit(currentCommit); err != nil {
		return err
	}

	currentVersion := versioninc.MustCurrentVersion(repoDir)
	edgeVersion := fmt.Sprintf("%s-edge.%s", currentVersion, currentCommit)
	if currentCommit == "" || currentCommit == "unknown" {
		edgeVersion = fmt.Sprintf("%s-edge", currentVersion)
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
	BundleDist(r, repoDir, edgeVersion, true)

	// 5. Deploy edge channel to GitHub Pages (sdkweb edge CDN)
	opts := ghpages.Options{
		RootDir:  repoDir,
		Version:  edgeVersion,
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
