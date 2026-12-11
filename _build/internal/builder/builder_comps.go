package builder

import (
	"context"
	"fmt"
	"path/filepath"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/infinity6-ai/i6sdk/_build/internal/tasks"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

type compsContext struct {
	compGroup           *pipellel.CmdGroup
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
	updatePipes         map[string]*pipellel.Pipe
	localReleasePipes   map[string]*pipellel.Pipe
	rootUpdate          *pipellel.Pipe
	rootLocalRelease    *pipellel.Pipe
}

// registerComps sets up all component-level targets, topological DAG wiring, and returns the compsContext.
func registerComps(hub *pipellel.Hub, repoDir string) *compsContext {
	cc := &compsContext{
		compGroup:         pipellel.NewGroup("comp", "Component operations"),
		updatePipes:       make(map[string]*pipellel.Pipe),
		localReleasePipes: make(map[string]*pipellel.Pipe),
	}

	// First pass: register update and local-release pipes for all components so dependencies can be wired
	for _, c := range comps.All() {
		comp := c.Name
		grp := cc.compGroup.SubGroup(comp, comp+" component operations")

		uPipe := hub.PipeV("comp-"+comp+"-update", func(ctx context.Context, r *execllel.Runner) {
			tasks.Tidy(r, comp, repoDir)
			tasks.Codegen(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("update").WithDesc("Update dependencies and generate code for " + comp)

		cc.updatePipes[comp] = uPipe
		cc.allCompUpdate = append(cc.allCompUpdate, uPipe)

		var lrArgs []string
		lrPipe := hub.PipeV("comp-"+comp+"-local-release", func(ctx context.Context, r *execllel.Runner) {
			ver := versioninc.MustCurrentVersion(repoDir)
			if len(lrArgs) > 0 && lrArgs[0] != "" {
				ver = lrArgs[0]
			}
			if err := tasks.LocalReleaseComp(r, repoDir, comp, ver, false); err != nil {
				panic(err)
			}
		}).WithArgs(&lrArgs).WithGroup(grp).WithCmd("local-release").WithDesc("Update internal dependencies, tidy, and tag release locally for " + comp)

		cc.localReleasePipes[comp] = lrPipe
		cc.allCompLocalRelease = append(cc.allCompLocalRelease, lrPipe)
	}

	// Wire inter-component update dependencies based on topological DAG
	for _, c := range comps.All() {
		uPipe := cc.updatePipes[c.Name]
		for _, dep := range c.Deps {
			if depPipe, ok := cc.updatePipes[dep]; ok {
				uPipe.DependsOn(depPipe)
			}
		}
	}

	// Wire component local-release pipes strictly sequentially in topological order.
	// This prevents concurrent git commits, index.lock contention during local git module tidy,
	// and non-deterministic commit history across sibling components.
	allComps := comps.All()
	for i, c := range allComps {
		lrPipe := cc.localReleasePipes[c.Name]
		for _, dep := range c.Deps {
			if depLrPipe, ok := cc.localReleasePipes[dep]; ok {
				lrPipe.DependsOn(depLrPipe)
			}
		}
		if i > 0 {
			prevComp := allComps[i-1]
			if prevLrPipe, ok := cc.localReleasePipes[prevComp.Name]; ok {
				lrPipe.DependsOn(prevLrPipe)
			}
		}
	}

	// Root update target: orchestrates all component updates respecting topological DAG
	cc.rootUpdate = hub.Pipes("update", cc.allCompUpdate...).
		WithDesc("Update all components respecting topological DAG")

	// Root local-release target: depends on every component local-release, then tidies root and creates root version tag
	var rootLrArgs []string
	cc.rootLocalRelease = hub.PipeV("local-release", func(ctx context.Context, r *execllel.Runner) {
		ver := versioninc.MustCurrentVersion(repoDir)
		if len(rootLrArgs) > 0 && rootLrArgs[0] != "" {
			ver = rootLrArgs[0]
		}
		if err := tasks.LocalReleaseRoot(r, repoDir, ver, false); err != nil {
			panic(err)
		}
	}).WithArgs(&rootLrArgs).DependsOn(cc.allCompLocalRelease...).
		WithDesc("Perform full monorepo local release across all components and tag root version locally (no push)")

	// Second pass: register leaf and test pipes for each component
	for _, c := range comps.All() {
		comp := c.Name
		grp := cc.compGroup.SubGroup(comp, comp+" component operations")
		uPipe := cc.updatePipes[comp]

		// comp <name> clean
		cleanPipe := hub.PipeV("comp-"+comp+"-clean", func(ctx context.Context, r *execllel.Runner) {
			tasks.Clean(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("clean").WithDesc("Remove target and dist directories for " + comp)
		cc.allCompClean = append(cc.allCompClean, cleanPipe)

		// comp <name> tidy
		tidyPipe := hub.PipeV("comp-"+comp+"-tidy", func(ctx context.Context, r *execllel.Runner) {
			tasks.Tidy(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("tidy").WithDesc("Run go mod tidy for " + comp)
		cc.allCompTidy = append(cc.allCompTidy, tidyPipe)

		// comp <name> lint
		lintPipe := hub.PipeV("comp-"+comp+"-lint", func(ctx context.Context, r *execllel.Runner) {
			tasks.Lint(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("lint").WithDesc("Run go vet for " + comp)
		cc.allCompLint = append(cc.allCompLint, lintPipe)

		// comp <name> fmt
		fmtPipe := hub.PipeV("comp-"+comp+"-fmt", func(ctx context.Context, r *execllel.Runner) {
			tasks.Fmt(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("fmt").WithDesc("Run go fmt for " + comp)
		cc.allCompFmt = append(cc.allCompFmt, fmtPipe)

		// comp <name> codegen
		codegenPipe := hub.PipeV("comp-"+comp+"-codegen", func(ctx context.Context, r *execllel.Runner) {
			tasks.Codegen(r, comp, repoDir)
		}).WithGroup(grp).WithCmd("codegen").WithDesc("Run go generate for " + comp)
		cc.allCompCodegen = append(cc.allCompCodegen, codegenPipe)

		// comp <name> version
		hub.PipeV("comp-"+comp+"-version", func(ctx context.Context, r *execllel.Runner) {
			fmt.Println(versioninc.MustCurrentVersion(repoDir))
		}).WithGroup(grp).WithCmd("version").WithDesc("Print current version for " + comp)

		// Atomic tests for component:
		// 1. test-source
		tSource := hub.PipeV("comp-"+comp+"-test-source", func(ctx context.Context, r *execllel.Runner) {
			tasks.CheckSource(r, repoDir, comp)
		}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-source").WithDesc("Run source checks (cyclic imports, no replaces, mod verify) for " + comp)
		cc.allCompSourceTests = append(cc.allCompSourceTests, tSource)

		// 2. test-unit
		compDir := filepath.Join(repoDir, comp)
		tUnit := hub.PipeV("comp-"+comp+"-test-unit", func(ctx context.Context, r *execllel.Runner) {
			tasks.CheckUnit(r, compDir)
		}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-unit").WithDesc("Run unit tests for " + comp)
		cc.allCompUnitTests = append(cc.allCompUnitTests, tUnit)

		compStdTests := []*pipellel.Pipe{tSource, tUnit}

		// 3. test-web (where applicable: sdkweb, sdkdocs)
		if comps.HasWebTest(comp) {
			tWeb := hub.PipeV("comp-"+comp+"-test-web", func(ctx context.Context, r *execllel.Runner) {
				tasks.CheckWeb(r, compDir)
			}).DependsOn(uPipe).WithGroup(grp).WithCmd("test-web").WithDesc("Run web tests for " + comp)
			compStdTests = append(compStdTests, tWeb)
			cc.allCompWebTests = append(cc.allCompWebTests, tWeb)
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
		cc.allCompRemoteTests = append(cc.allCompRemoteTests, tRemote)

		// comp <name> test (standard test aggregate for component)
		hub.Pipes("comp-"+comp+"-test", compStdTests...).
			WithGroup(grp).WithCmd("test").
			WithDesc("Run standard tests (unit, web, script) for " + comp)

		cc.allCompStdTests = append(cc.allCompStdTests, compStdTests...)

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
				case "sdkdocs":
					tasks.BundleSdkDocs(r, repoDir, ver, false)
				}
			}).WithArgs(&compBundleArgs).
				WithGroup(grp).
				WithCmd("bundle").
				WithDesc("Build distribution artifacts for " + comp)
		}
	}

	return cc
}
