package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/execllel/shs/shsgit"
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
	if !tagExistsLocally(repoDir, "versionz/"+version) {
		shsgit.UpstreamCheck.Cmd(r, "id:check-upstream", "-C", repoDir).MustWait()
	}
	ReleaseExists(r, repoDir, version, true)
	return nil
}
