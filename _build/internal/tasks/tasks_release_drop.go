package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
)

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
					treeRes := execz.Cmd("git", "write-tree").Dir(tmpClone).CaptureStdoutOnly().Run()
					if treeRes.IsSuccess() {
						treeHash := strings.TrimSpace(treeRes.StdoutString())
						commitRes := execz.Cmd("git", "commit-tree", treeHash, "-m", fmt.Sprintf("drop release: %s", version)).Dir(tmpClone).CaptureStdoutOnly().Run()
						if commitRes.IsSuccess() {
							commitHash := strings.TrimSpace(commitRes.StdoutString())
							execz.Cmd("git", "update-ref", "refs/heads/gh-pages", commitHash).Dir(tmpClone).Run()
							execz.Cmd("git", "push", "-f", "origin", "gh-pages:refs/heads/gh-pages").Dir(tmpClone).Env("GIT_SSH_COMMAND", "ssh").Run()
						}
					}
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
