package builder

import (
	"context"
	"fmt"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/execllel/pipellel/pipellelcmd"
	"github.com/infinity6-ai/gox/godev/shgodev"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/tasks"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// Register configures all pipeline targets, dependency graphs, and CLI command groups.
func Register(hub *pipellel.Hub, repoDirOpt ...string) {
	repoDir := "."
	if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
		repoDir = repoDirOpt[0]
	}

	compGroup := pipellel.NewGroup("comp", "Component operations")

	var (
		allCompClean        []*pipellel.Pipe
		allCompTidy         []*pipellel.Pipe
		allCompLint         []*pipellel.Pipe
		allCompFmt          []*pipellel.Pipe
		allCompCodegen      []*pipellel.Pipe
		allCompUpdate       []*pipellel.Pipe
		allCompLocalRelease []*pipellel.Pipe
		allCompSourceTests  []*pipellel.Pipe
		allCompUnitTests    []*pipellel.Pipe
		allCompWebTests     []*pipellel.Pipe
		allCompStdTests     []*pipellel.Pipe
		allCompRemoteTests  []*pipellel.Pipe

		updatePipes       = make(map[string]*pipellel.Pipe)
		localReleasePipes = make(map[string]*pipellel.Pipe)
	)

	// First pass: register update and local-release pipes for all components so dependencies can be wired
	for _, c := range comps.All() {
		comp := c.Name
		grp := compGroup.SubGroup(comp, comp+" component operations")

		uPipe := hub.PipeV("comp-"+comp+"-update", func(ctx context.Context, r *execllel.Runner) {
			tasks.Tidy(r, comp, repoDir)
			tasks.Codegen(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("update").WithDesc("Update dependencies and generate code for " + comp)

		updatePipes[comp] = uPipe
		allCompUpdate = append(allCompUpdate, uPipe)

		var lrArgs []string
		lrPipe := hub.PipeV("comp-"+comp+"-local-release", func(ctx context.Context, r *execllel.Runner) {
			ver := versioninc.MustCurrentVersion(repoDir)
			if len(lrArgs) > 0 && lrArgs[0] != "" {
				ver = lrArgs[0]
			}
			_ = tasks.LocalReleaseComp(r, repoDir, comp, ver, false)
		}).WithArgs(&lrArgs).WithGroup(grp).WithCmd("local-release").WithDesc("Update internal dependencies, tidy, and tag release locally for " + comp)

		localReleasePipes[comp] = lrPipe
		allCompLocalRelease = append(allCompLocalRelease, lrPipe)
	}

	// Wire inter-component update dependencies based on topological DAG
	for _, c := range comps.All() {
		uPipe := updatePipes[c.Name]
		lrPipe := localReleasePipes[c.Name]
		for _, dep := range c.Deps {
			if depPipe, ok := updatePipes[dep]; ok {
				uPipe.DependsOn(depPipe)
			}
			if depLrPipe, ok := localReleasePipes[dep]; ok {
				lrPipe.DependsOn(depLrPipe)
			}
		}
	}

	// Root update target: orchestrates all component updates respecting topological DAG
	rootUpdate := hub.Pipes("update", allCompUpdate...).
		WithDesc("Update all components respecting topological DAG")

	// Root local-release target: depends on every component local-release, then tidies root and creates root version tag
	var rootLrArgs []string
	rootLocalRelease := hub.PipeV("local-release", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(rootLrArgs) > 0 && rootLrArgs[0] != "" {
			ver = rootLrArgs[0]
		}
		_ = tasks.LocalReleaseRoot(r, repoDir, ver, false)
	}).WithArgs(&rootLrArgs).DependsOn(allCompLocalRelease...).
		WithDesc("Perform full monorepo local release across all components and tag root version locally (no push)")

	// Second pass: register leaf and test pipes for each component
	for _, c := range comps.All() {
		comp := c.Name
		grp := compGroup.SubGroup(comp, comp+" component operations")
		uPipe := updatePipes[comp]

		// comp <name> clean
		cleanPipe := hub.PipeV("comp-"+comp+"-clean", func(ctx context.Context, r *execllel.Runner) {
			tasks.Clean(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("clean").WithDesc("Remove target and dist directories for " + comp)
		allCompClean = append(allCompClean, cleanPipe)

		// comp <name> tidy
		tidyPipe := hub.PipeV("comp-"+comp+"-tidy", func(ctx context.Context, r *execllel.Runner) {
			tasks.Tidy(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("tidy").WithDesc("Run go mod tidy for " + comp)
		allCompTidy = append(allCompTidy, tidyPipe)

		// comp <name> lint
		lintPipe := hub.PipeV("comp-"+comp+"-lint", func(ctx context.Context, r *execllel.Runner) {
			tasks.Lint(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("lint").WithDesc("Run go vet for " + comp)
		allCompLint = append(allCompLint, lintPipe)

		// comp <name> fmt
		fmtPipe := hub.PipeV("comp-"+comp+"-fmt", func(ctx context.Context, r *execllel.Runner) {
			tasks.Fmt(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("fmt").WithDesc("Run go fmt for " + comp)
		allCompFmt = append(allCompFmt, fmtPipe)

		// comp <name> codegen
		codegenPipe := hub.PipeV("comp-"+comp+"-codegen", func(ctx context.Context, r *execllel.Runner) {
			tasks.Codegen(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("codegen").WithDesc("Run go generate for " + comp)
		allCompCodegen = append(allCompCodegen, codegenPipe)

		// comp <name> version
		hub.PipeV("comp-"+comp+"-version", func(ctx context.Context, r *execllel.Runner) {
			fmt.Println(versioninc.MustCurrentVersion(repoDir))
		}).WithGroup(grp).WithCmd("version").WithDesc("Print current version for " + comp)

		// Atomic tests for component:
		// 1. test-source
		tSource := hub.PipeV("comp-"+comp+"-test-source", func(ctx context.Context, r *execllel.Runner) {
			tasks.CheckSource(r, repoDir, comp)
		}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-source").WithDesc("Run source checks (cyclic imports, no replaces, mod verify) for " + comp)
		allCompSourceTests = append(allCompSourceTests, tSource)

		// 2. test-unit
		compDir := filepath.Join(repoDir, comp)
		tUnit := hub.PipeV("comp-"+comp+"-test-unit", func(ctx context.Context, r *execllel.Runner) {
			tasks.CheckUnit(r, compDir)
		}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-unit").WithDesc("Run unit tests for " + comp)
		allCompUnitTests = append(allCompUnitTests, tUnit)

		compStdTests := []*pipellel.Pipe{tSource, tUnit}

		// 3. test-web (where applicable: sdkweb, sdkdocs)
		if comps.HasWebTest(comp) {
			tWeb := hub.PipeV("comp-"+comp+"-test-web", func(ctx context.Context, r *execllel.Runner) {
				tasks.CheckWeb(r, compDir)
			}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-web").WithDesc("Run web tests for " + comp)
			compStdTests = append(compStdTests, tWeb)
			allCompWebTests = append(allCompWebTests, tWeb)
		}

		// 4. test-script (where cmd_unit_test.sh exists: sdkpy, sdkweb)
		if comps.HasTestScript(repoDir, comp) {
			tScript := hub.PipeV("comp-"+comp+"-test-script", func(ctx context.Context, r *execllel.Runner) {
				tasks.CheckScript(r, compDir)
			}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-script").WithDesc("Run CLI script tests for " + comp)
			compStdTests = append(compStdTests, tScript)
		}

		// 5. test-remote (STRICTLY ISOLATED: never included in std tests or root test)
		tRemote := hub.PipeV("comp-"+comp+"-test-remote", func(ctx context.Context, r *execllel.Runner) {
			tasks.CheckRemote(r, compDir)
		}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-remote").WithDesc("Run remote tests for " + comp + " (explicit target only)")
		allCompRemoteTests = append(allCompRemoteTests, tRemote)

		// comp <name> test (standard test aggregate for component)
		hub.Pipes("comp-"+comp+"-test", compStdTests...).
			WithGroup(grp).WithCmd("test").
			WithDesc("Run standard tests (unit, web, script) for " + comp)

		allCompStdTests = append(allCompStdTests, compStdTests...)

		// comp <name> bundle (sdkpy, sdkweb, i6cli)
		if comps.HasBundle(comp) {
			var compBundleArgs []string
			hub.PipeV("comp-"+comp+"-bundle", func(ctx context.Context, r *execllel.Runner) {
				ver := versioninc.MustCurrentVersion(repoDir)
				if len(compBundleArgs) > 0 && compBundleArgs[0] != "" {
					ver = compBundleArgs[0]
				}
				switch comp {
				case "i6cli":
					tasks.BundleCli(r, repoDir, ver, false)
				case "sdkpy":
					tasks.BundleSdkPy(r, repoDir, ver, false)
				case "sdkweb":
					tasks.BundleSdkWeb(r, repoDir, ver, false)
				}
			}).WithArgs(&compBundleArgs).
				WithGroup(grp).
				WithCmd("bundle").
				WithDesc("Build distribution artifacts for " + comp)
		}
	}

	// Root Level Targets:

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

	hub.Pipes("tidy", append([]*pipellel.Pipe{rootTidy}, allCompTidy...)...).
		WithDesc("Run go mod tidy across root and all components in parallel")

	hub.Pipes("lint", append([]*pipellel.Pipe{rootLint}, allCompLint...)...).
		WithDesc("Run go vet across root and all components in parallel")

	hub.Pipes("fmt", append([]*pipellel.Pipe{rootFmt}, allCompFmt...)...).
		WithDesc("Run go fmt across root and all components in parallel")

	hub.Pipes("codegen", allCompCodegen...).WithDesc("Run go generate across all components in parallel")

	// root work-init
	hub.PipeV("work-init", func(ctx context.Context, r *execllel.Runner) {
		tasks.WorkInit(r, repoDir)
	}).WithDesc("Cleanly initialize go.work containing . and all 15 monorepo components")

	// root version
	hub.PipeV("version", func(ctx context.Context, r *execllel.Runner) {
		fmt.Println(versioninc.MustCurrentVersion(repoDir))
	}).WithDesc("Print current monorepo version")

	// root version-inc
	hub.PipeV("version-inc", func(ctx context.Context, r *execllel.Runner) {
		tasks.VersionInc(repoDir)
	}).WithDesc("Increment patch version number in versionz and print new version")

	// root test-source: runs source checks across all components in parallel
	hub.Pipes("test-source", allCompSourceTests...).
		DependsOn(rootUpdate).
		WithDesc("Run source checks (cyclic imports, no replaces, mod verify) across all components in parallel")

	// root test-unit: runs pure unit tests across all components in parallel
	hub.Pipes("test-unit", allCompUnitTests...).
		DependsOn(rootUpdate).
		WithDesc("Run pure unit tests across all components in parallel")

	// root test-web: runs web tests across sdkweb and sdkdocs
	hub.Pipes("test-web", allCompWebTests...).
		DependsOn(rootUpdate).
		WithDesc("Run web tests for sdkweb and sdkdocs")

	// root test-root: unit tests for _build
	rootTest := hub.PipeV("test-root", func(ctx context.Context, r *execllel.Runner) {
		tasks.CheckRoot(r, repoDir)
	}).WithDesc("Run unit tests for _build")

	// root verify: multi-language SDK API schema conformance
	verifyPipe := hub.PipeV("verify", func(ctx context.Context, r *execllel.Runner) {
		tasks.CheckConformance(r, repoDir)
	}).WithDesc("Run mold verify to test multi-language SDK API schema conformance")

	hub.Pipes("test", append([]*pipellel.Pipe{rootTest, verifyPipe}, allCompStdTests...)...).
		DependsOn(rootUpdate).
		WithDesc("Run all standard tests across root and all components in parallel (after update)")

	// root test-remote: runs remote tests across all components (EXPLICIT ONLY)
	hub.Pipes("test-remote", allCompRemoteTests...).
		DependsOn(rootUpdate).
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
		WithDesc("Build distribution artifacts for sdkpy, sdkweb, and i6cli into dist/")

	// root infer-demo
	var inferDemoExtraArgs []string
	hub.PipeV("infer-demo", func(ctx context.Context, r *execllel.Runner) {
		tasks.InferDemo(r, repoDir, inferDemoExtraArgs)
	}).WithExtraArgs(&inferDemoExtraArgs).
		WithDesc("Launch Python inference demo server")

	// release group
	releaseGroup := pipellel.NewGroup("release", "Release management operations")

	var releaseExistsArgs []string
	hub.PipeV("release-exists", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseExistsArgs) > 0 && releaseExistsArgs[0] != "" {
			ver = releaseExistsArgs[0]
		}
		if tasks.ReleaseExists(repoDir, ver) {
			fmt.Printf("tag %s exists\n", ver)
		} else {
			fmt.Printf("tag %s does not exist\n", ver)
		}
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
		if err := tasks.ReleaseNotExists(repoDir, ver); err != nil {
			panic(err)
		}
		fmt.Printf("tag %s does not exist\n", ver)
	}).WithArgs(&releaseNotExistsArgs).
		WithGroup(releaseGroup).
		WithCmd("not-exists").
		WithDesc("Check if a release tag does NOT exist locally or on remote origin")

	var releaseDropArgs []string
	hub.PipeV("release-drop", func(ctx context.Context, r *execllel.Runner) {
		for _, v := range releaseDropArgs {
			_ = tasks.ReleaseDrop(r, repoDir, v)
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
		_ = tasks.ReleasePush(r, repoDir, ver)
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
		_ = tasks.ReleaseDo(r, repoDir, ver)
	}).WithArgs(&releaseDoArgs).
		DependsOn(rootLocalRelease).
		WithGroup(releaseGroup).
		WithCmd("do").
		WithDesc("Perform full monorepo release (clean check, local release in DAG order, tests, and push tags to origin)")

	hub.PipeV("release-edge", func(ctx context.Context, r *execllel.Runner) {
		_ = tasks.ReleaseEdge(r, repoDir)
	}).WithGroup(releaseGroup).
		WithCmd("edge").
		WithDesc("Full local edge release channel (query edge manifest, build bundles, deploy to gh-pages edge channel, push next)")

	var releaseLocalArgs []string
	hub.PipeV("release-local", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(releaseLocalArgs) > 0 && releaseLocalArgs[0] != "" {
			ver = releaseLocalArgs[0]
		}
		for _, comp := range comps.Names() {
			_ = tasks.LocalReleaseComp(r, repoDir, comp, ver, false)
		}
		_ = tasks.LocalReleaseRoot(r, repoDir, ver, false)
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

	if verLr, ok := localReleasePipes["versionz"]; ok {
		verLr.DependsOn(releaseCheck)
	}

	// code group
	codeGroup := pipellel.NewGroup("code", "Codebase checks and operations")

	var codeIsCleanArgs []string
	hub.PipeV("code-is-clean", func(ctx context.Context, r *execllel.Runner) {
		tasks.CodeIsClean(r, repoDir, codeIsCleanArgs...)
	}).WithArgs(&codeIsCleanArgs).
		WithGroup(codeGroup).
		WithCmd("is-clean").
		WithDesc("Check if git working tree (or specified path) has uncommitted changes")

	// dep group
	depGroup := pipellel.NewGroup("dep", "Dependency synchronization operations")

	var setGoxArgs []string
	hub.PipeV("dep-set-gox", func(ctx context.Context, r *execllel.Runner) {
		if len(setGoxArgs) == 0 || setGoxArgs[0] == "" {
			panic(fmt.Errorf("target version is required: ./buildv2.sh dep set-gox <version>"))
		}
		ver := setGoxArgs[0]
		allMods := append([]string{"."}, comps.Names()...)
		for _, m := range allMods {
			goMod := filepath.Join(repoDir, m, "go.mod")
			if m == "." {
				goMod = filepath.Join(repoDir, "go.mod")
			}
			shgodev.Godev.Cmd(r, "gomod", "dep", "set-version", "--prefix", "github.com/infinity6-ai/gox", "--target-version", ver, "-i", goMod)
		}
		r.MustWait()
		tasks.Tidy(r, ".", repoDir)
		for _, comp := range comps.Names() {
			tasks.Tidy(r, comp, repoDir)
		}
	}).WithArgs(&setGoxArgs, pipellelcmd.ExactArgs(1)).
		WithGroup(depGroup).
		WithCmd("set-gox").
		WithDesc("Update all github.com/infinity6-ai/gox/* dependency versions across all components and root")

	var setSdkArgs []string
	hub.PipeV("dep-set-sdk", func(ctx context.Context, r *execllel.Runner) {
		if len(setSdkArgs) == 0 || setSdkArgs[0] == "" {
			panic(fmt.Errorf("target version is required: ./buildv2.sh dep set-sdk <version>"))
		}
		ver := setSdkArgs[0]
		allMods := append([]string{"."}, comps.Names()...)
		for _, m := range allMods {
			goMod := filepath.Join(repoDir, m, "go.mod")
			if m == "." {
				goMod = filepath.Join(repoDir, "go.mod")
			}
			shgodev.Godev.Cmd(r, "gomod", "dep", "set-version", "--prefix", "github.com/infinity6-ai/i6sdk", "--target-version", ver, "-i", goMod)
		}
		r.MustWait()
		tasks.Tidy(r, ".", repoDir)
		for _, comp := range comps.Names() {
			tasks.Tidy(r, comp, repoDir)
		}
	}).WithArgs(&setSdkArgs, pipellelcmd.ExactArgs(1)).
		WithGroup(depGroup).
		WithCmd("set-sdk").
		WithDesc("Update all github.com/infinity6-ai/i6sdk/* dependency versions across all components and root")

	// dispatch: execute a command inside each component module directory in topological DAG order (requires -- <cmd> [args...])
	var dispatchExtraArgs []string
	dispatchValidator := func(args []string) error {
		if len(args) > 0 {
			return fmt.Errorf("dispatch requires '-- <command> [args...]': received %q before '--'", strings.Join(args, " "))
		}
		return nil
	}

	hub.PipeV("dispatch", func(ctx context.Context, r *execllel.Runner) {
		if len(dispatchExtraArgs) == 0 {
			panic(fmt.Errorf("command is required after '--': ./buildv2.sh dispatch -- <cmd> [args...]"))
		}
		tasks.Dispatch(r, repoDir, dispatchExtraArgs)
	}).WithArgs(nil, dispatchValidator).
		WithExtraArgs(&dispatchExtraArgs).
		WithDesc("Execute a command across all component module directories in topological DAG order (requires -- <cmd> [args...])")
}
