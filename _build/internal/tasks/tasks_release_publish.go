package tasks

import (
	"fmt"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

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
