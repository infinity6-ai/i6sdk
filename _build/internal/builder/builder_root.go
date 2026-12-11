package builder

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/i6sdk/_build/internal/tasks"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// registerRoot sets up all monorepo root-level targets (clean, tidy, lint, fmt, codegen, work-init, test suites, verify, bundle).
func registerRoot(hub *pipellel.Hub, repoDir string, cc *compsContext) {
	// root clean
	hub.PipeV("clean", func(ctx context.Context, r *execllel.Runner) {
		tasks.Clean(r, ".", repoDir)
	}).WithDesc("Recursively remove all target and dist directories across all components")

	// root tidy, lint, fmt, codegen
	rootTidy := hub.PipeV("tidy-root", func(ctx context.Context, r *execllel.Runner) {
		tasks.Tidy(r, ".", repoDir)
	}).WithDesc("Run go mod tidy in root module")

	rootLint := hub.PipeV("lint-root", func(ctx context.Context, r *execllel.Runner) {
		tasks.Lint(r, ".", repoDir)
	}).WithDesc("Run go vet in root module and _build")

	rootFmt := hub.PipeV("fmt-root", func(ctx context.Context, r *execllel.Runner) {
		tasks.Fmt(r, ".", repoDir)
	}).WithDesc("Run go fmt in root module")

	hub.Pipes("tidy", append([]*pipellel.Pipe{rootTidy}, cc.allCompTidy...)...).
		WithDesc("Run go mod tidy across root and all components in parallel")

	hub.Pipes("lint", append([]*pipellel.Pipe{rootLint}, cc.allCompLint...)...).
		WithDesc("Run go vet across root and all components in parallel")

	hub.Pipes("fmt", append([]*pipellel.Pipe{rootFmt}, cc.allCompFmt...)...).
		WithDesc("Run go fmt across root and all components in parallel")

	hub.Pipes("codegen", cc.allCompCodegen...).WithDesc("Run go generate across all components in parallel")

	// root work-init
	hub.PipeV("work-init", func(ctx context.Context, r *execllel.Runner) {
		tasks.WorkInit(r, repoDir)
	}).WithDesc("Cleanly initialize go.work containing . and all 14 monorepo components")

	// root version
	hub.PipeV("version", func(ctx context.Context, r *execllel.Runner) {
		fmt.Println(versioninc.MustCurrentVersion(repoDir))
	}).WithDesc("Print current monorepo version")

	// root version-inc
	hub.PipeV("version-inc", func(ctx context.Context, r *execllel.Runner) {
		tasks.VersionInc(repoDir)
	}).WithDesc("Increment patch version number in versionz and print new version")

	// root test-source: runs source checks across all components in parallel
	hub.Pipes("test-source", cc.allCompSourceTests...).
		DependsOn(cc.rootUpdate).
		WithDesc("Run source checks (cyclic imports, no replaces, mod verify) across all components in parallel")

	// root test-unit: runs pure unit tests across all components in parallel
	hub.Pipes("test-unit", cc.allCompUnitTests...).
		DependsOn(cc.rootUpdate).
		WithDesc("Run pure unit tests across all components in parallel")

	// root test-web: runs web tests across sdkweb and sdkdocs
	hub.Pipes("test-web", cc.allCompWebTests...).
		DependsOn(cc.rootUpdate).
		WithDesc("Run web tests for sdkweb and sdkdocs")

	// root test-root: unit tests for _build
	rootTest := hub.PipeV("test-root", func(ctx context.Context, r *execllel.Runner) {
		tasks.CheckRoot(r, repoDir)
	}).WithDesc("Run unit tests for _build")

	// root verify: multi-language SDK API schema conformance
	verifyPipe := hub.PipeV("verify", func(ctx context.Context, r *execllel.Runner) {
		tasks.CheckConformance(r, repoDir)
	}).DependsOn(cc.rootUpdate).
		WithDesc("Run forgez verify to test multi-language SDK API schema conformance")

	hub.Pipes("test", append([]*pipellel.Pipe{rootTest, verifyPipe}, cc.allCompStdTests...)...).
		DependsOn(cc.rootUpdate).
		WithDesc("Run all standard tests across root and all components in parallel (after update)")

	// root test-remote: runs remote tests across all components (EXPLICIT ONLY)
	hub.Pipes("test-remote", cc.allCompRemoteTests...).
		DependsOn(cc.rootUpdate).
		WithDesc("Run remote tests across all components (explicit target only)")

	// root bundle: multi-language distribution bundler
	var bundleArgs []string
	hub.PipeV("bundle", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(bundleArgs) > 0 && bundleArgs[0] != "" {
			ver = bundleArgs[0]
		}
		tasks.BundleDist(r, repoDir, ver, false)
	}).WithArgs(&bundleArgs).
		WithDesc("Build distribution artifacts for sdkpy, sdkweb, sdkdocs, and i6cli into dist/")
}
