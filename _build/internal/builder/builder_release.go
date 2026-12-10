package builder

import (
	"context"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/must"
	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/execllel/pipellel/pipellelcmd"
	"github.com/infinity6-ai/i6sdk/_build/internal/ghpages"
	"github.com/infinity6-ai/i6sdk/_build/internal/tasks"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// registerRelease sets up all release management commands and pre-flight gates.
func registerRelease(hub *pipellel.Hub, repoDir string, cc *compsContext) {
	releaseGroup := pipellel.NewGroup("release", "Release management operations")

	var releaseExistsArgs []string
	hub.PipeV("release-exists", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseExistsArgs) > 0 && releaseExistsArgs[0] != "" {
			ver = releaseExistsArgs[0]
		}
		tasks.ReleaseExists(r, repoDir, ver, false)
	}).WithArgs(&releaseExistsArgs).
		WithGroup(releaseGroup).
		WithCmd("exists").
		WithDesc("Check if a release tag exists locally or on remote origin")

	var releaseNotExistsArgs []string
	hub.PipeV("release-not-exists", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseNotExistsArgs) > 0 && releaseNotExistsArgs[0] != "" {
			ver = releaseNotExistsArgs[0]
		}
		tasks.ReleaseExists(r, repoDir, ver, true)
	}).WithArgs(&releaseNotExistsArgs).
		WithGroup(releaseGroup).
		WithCmd("not-exists").
		WithDesc("Check if a release tag does NOT exist locally or on remote origin")

	var releaseDropArgs []string
	hub.PipeV("release-drop", func(ctx context.Context, r *execllel.Runner) {
		for _, v := range releaseDropArgs {
			must.Must(tasks.ReleaseDrop(r, repoDir, v))
		}
	}).WithArgs(&releaseDropArgs, pipellelcmd.MinimumNArgs(1)).
		WithGroup(releaseGroup).
		WithCmd("drop").
		WithDesc("Delete release tags locally and on remote origin for all components and root (requires <version>...)")

	var releasePushArgs []string
	hub.PipeV("release-push", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releasePushArgs) > 0 && releasePushArgs[0] != "" {
			ver = releasePushArgs[0]
		}
		if err := tasks.ReleasePush(r, repoDir, ver); err != nil {
			panic(err)
		}
	}).WithArgs(&releasePushArgs).
		WithGroup(releaseGroup).
		WithCmd("push").
		WithDesc("Push branch HEAD and all 16 release tags for current version to origin (no force)")

	var releaseDoArgs []string
	hub.PipeV("release-do", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseDoArgs) > 0 && releaseDoArgs[0] != "" {
			ver = releaseDoArgs[0]
		}
		if err := tasks.ReleaseDoFinish(r, repoDir, ver); err != nil {
			panic(err)
		}
	}).WithArgs(&releaseDoArgs).
		DependsOn(cc.rootLocalRelease).
		WithGroup(releaseGroup).
		WithCmd("do").
		WithDesc("Perform full monorepo release (clean check, local release in DAG order, tests, and push tags to origin)")

	hub.PipeV("release-edge", func(ctx context.Context, r *execllel.Runner) {
		if err := tasks.ReleaseEdge(r, repoDir); err != nil {
			panic(err)
		}
	}).WithGroup(releaseGroup).
		WithCmd("edge").
		WithDesc("Full local edge release channel (query edge manifest, build bundles, deploy to gh-pages edge channel, push next)")

	var releaseGhPagesArgs []string
	hub.PipeV("release-ghpages", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseGhPagesArgs) > 0 && releaseGhPagesArgs[0] != "" {
			ver = releaseGhPagesArgs[0]
		}
		opts := ghpages.Options{
			RootDir:  repoDir,
			Version:  ver,
			Channels: []string{"latest"},
		}
		if err := ghpages.Publish(opts); err != nil {
			panic(err)
		}
	}).WithArgs(&releaseGhPagesArgs).
		WithGroup(releaseGroup).
		WithCmd("ghpages").
		WithDesc("Publish current dist/ release artifacts to orphaned gh-pages branch")

	var releaseGithubArgs []string
	hub.PipeV("release-github", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseGithubArgs) > 0 && releaseGithubArgs[0] != "" {
			ver = releaseGithubArgs[0]
		}
		if err := tasks.ReleaseGithub(r, repoDir, ver); err != nil {
			panic(err)
		}
	}).WithArgs(&releaseGithubArgs).
		WithGroup(releaseGroup).
		WithCmd("github").
		WithDesc("Publish current distribution artifacts to GitHub Release for current version")

	hub.PipeV("release-github-edge", func(ctx context.Context, r *execllel.Runner) {
		if err := tasks.ReleaseGithubEdge(r, repoDir); err != nil {
			panic(err)
		}
	}).WithGroup(releaseGroup).
		WithCmd("github-edge").
		WithDesc("Publish current edge distribution artifacts to GitHub Pre-release edge")

	var releaseLocalArgs []string
	hub.PipeV("release-local", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseLocalArgs) > 0 && releaseLocalArgs[0] != "" {
			ver = releaseLocalArgs[0]
		}
		if err := tasks.ReleaseLocal(r, repoDir, ver, false); err != nil {
			panic(err)
		}
	}).WithArgs(&releaseLocalArgs).
		WithGroup(releaseGroup).
		WithCmd("local").
		WithDesc("Performs full monorepo release locally without pushing")

	// Release pre-flight gate: verify working tree is clean, synced with upstream, and tag does NOT already exist
	runReleaseCheck := func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if err := tasks.ReleaseCheck(r, repoDir, ver); err != nil {
			panic(err)
		}
	}

	releaseCheck := hub.PipeV("release-check", runReleaseCheck).
		WithDesc("Pre-flight release gate: verify clean tree, synced upstream, and tag does not exist")

	hub.PipeV("release-check-cmd", runReleaseCheck).
		WithGroup(releaseGroup).
		WithCmd("check").
		WithDesc("Pre-flight release gate: verify clean tree, synced upstream, and tag does not exist")

	releaseCodegenClean := hub.PipeV("release-codegen-clean", func(ctx context.Context, r *execllel.Runner) {
		if err := tasks.ReleaseCodegenClean(r, repoDir); err != nil {
			panic(err)
		}
	}).DependsOn(releaseCheck).
		WithDesc("Run topological codegen and verify working tree remains clean")

	if verLr, ok := cc.localReleasePipes["versionz"]; ok {
		verLr.DependsOn(releaseCheck)
		verLr.DependsOn(releaseCodegenClean)
	}
}
