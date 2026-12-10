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
)

// registerGroups sets up the auxiliary command groups: code (is-clean), dep (set-gox, set-sdk), and dispatch.
func registerGroups(hub *pipellel.Hub, repoDir string) {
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
