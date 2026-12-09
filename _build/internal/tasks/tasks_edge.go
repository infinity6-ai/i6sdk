package tasks

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// getGitBranch returns the current active branch name.
func getGitBranch(repoDir string) (string, error) {
	cmd := exec.Command("git", "rev-parse", "--abbrev-ref", "HEAD")
	cmd.Dir = repoDir
	out, err := cmd.Output()
	if err != nil {
		return "", fmt.Errorf("failed to get current git branch: %w", err)
	}
	return strings.TrimSpace(string(out)), nil
}

// checkRemoteEdgeVersion checks if currentVersion has already been released to the edge channel.
func checkRemoteEdgeVersion(currentVersion string) error {
	client := &http.Client{Timeout: 3 * time.Second}
	resp, err := client.Get("https://sdk.lp.infinity6.ai/release/i6/edge/version.json")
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
	if err := checkUpstreamSynced(repoDir); err != nil {
		return err
	}

	currentVersion := versioninc.MustCurrentVersion(repoDir)
	if err := checkRemoteEdgeVersion(currentVersion); err != nil {
		return err
	}

	// 3. Run test suites
	CheckUnit(r, repoDir)
	CheckWeb(r, filepath.Join(repoDir, "sdkweb"))

	// 4. Build edge distributions
	BundleDist(r, repoDir, currentVersion, true)

	// 5. Deploy edge channel to GitHub Pages
	opts := ghpages.Options{
		RootDir:  repoDir,
		Version:  currentVersion,
		Channels: []string{"edge"},
	}
	if err := ghpages.Publish(opts); err != nil {
		return fmt.Errorf("failed deploying edge artifacts to gh-pages: %w", err)
	}

	// 6. Fast-forward local and remote 'next' branch to match 'main'
	checkNextCmd := exec.Command("git", "show-ref", "--verify", "--quiet", "refs/heads/next")
	checkNextCmd.Dir = repoDir
	if err := checkNextCmd.Run(); err == nil {
		branchFwdCmd := exec.Command("git", "branch", "-f", "next", "main")
		branchFwdCmd.Dir = repoDir
		_ = branchFwdCmd.Run()
	}

	pushNextCmd := exec.Command("git", "push", "origin", "main:next")
	pushNextCmd.Dir = repoDir
	if out, err := pushNextCmd.CombinedOutput(); err != nil {
		return fmt.Errorf("failed pushing main:next to origin: %w (output: %s)", err, string(out))
	}

	return nil
}
