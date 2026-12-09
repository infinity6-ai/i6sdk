package tasks

import (
	"fmt"
	"path/filepath"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/must"
	"github.com/infinity6-ai/gox/godev/shgodev"
)

// CheckRoot runs unit tests for _build/internal/...
func CheckRoot(r *execllel.Runner, repoDir string) {
	if repoDir == "" {
		repoDir = "."
	}
	r.Push(r.Command("id:test:root", "go", "test", "./_build/internal/...").WithDir(repoDir)).MustWait()
}

// CheckSource runs source code validations for a component:
// 1. shgodev gomod check cyclic-imports
// 2. shgodev gomod check no-replaces
// 3. go mod verify
func CheckSource(r *execllel.Runner, repoDir string, comp string) {
	if repoDir == "" {
		repoDir = "."
	}
	goModPath := filepath.Join(repoDir, comp, "go.mod")
	absGoMod, err := filepath.Abs(goModPath)
	must.Must(err)

	compDir := filepath.Join(repoDir, comp)

	shgodev.Godev.Cmd(r, "gomod", "check", "cyclic-imports", absGoMod)
	shgodev.Godev.Cmd(r, "gomod", "check", "no-replaces", absGoMod)
	r.Push(r.Command("id:verify:"+comp, "go", "mod", "verify").WithDir(compDir))
	r.MustWait()
}

// CheckWork validates go.work for cyclic dependencies and absence of replaces using shgodev.
func CheckWork(r *execllel.Runner, repoDir string) {
	if repoDir == "" {
		repoDir = "."
	}
	goWorkPath := filepath.Join(repoDir, "go.work")
	absGoWork, err := filepath.Abs(goWorkPath)
	must.Must(err)

	shgodev.Godev.Cmd(r, "gowork", "check", "cyclic", absGoWork)
	shgodev.Godev.Cmd(r, "gowork", "check", "gomod-no-replaces", absGoWork)
	r.MustWait()
}

// CheckUnit runs pure unit tests (`^TestUnit.*$`) inside the component directory.
func CheckUnit(r *execllel.Runner, comp string) {
	r.Cmd("id:unit:"+comp, "go", "-C", comp, "test", "-run", "^TestUnit.*$", "./...").MustWait()
}

// CheckWeb runs browser / web tests (`^TestWeb.*$`) inside the component directory.
// Retries once if the initial execution fails due to transient browser disconnects.
func CheckWeb(r *execllel.Runner, comp string) {
	job := r.Cmd("id:web:"+comp, "go", "-C", comp, "test", "-v", "-count=1", "-timeout=90s", "-run", "^TestWeb.*$", "./...")
	if err := job.Wait(); err != nil {
		fmt.Printf("warning: web tests failed for %s, retrying once due to potential browser disconnect...\n", comp)
		r.Cmd("id:web-retry:"+comp, "go", "-C", comp, "test", "-v", "-count=1", "-timeout=90s", "-run", "^TestWeb.*$", "./...").MustWait()
	}
}

// CheckScript runs `./cmd_unit_test.sh all` inside the component directory.
func CheckScript(r *execllel.Runner, comp string) {
	r.Push(r.Command("id:script:"+comp, "./cmd_unit_test.sh", "all").WithDir(comp)).MustWait()
}

// CheckConformance executes `mold verify` to validate multi-language SDK API schema conformance.
func CheckConformance(r *execllel.Runner, repoDir string) {
	if repoDir == "" {
		repoDir = "."
	}
	moldDir := filepath.Join(repoDir, "mold")
	r.Push(r.Command("id:conformance:mold-verify", "go", "run", ".", "verify").WithDir(moldDir)).MustWait()
}

// CheckRemote runs remote cloud/API tests (`^TestRemote.*$`) inside the component directory.
// This is strictly isolated from standard test targets.
func CheckRemote(r *execllel.Runner, comp string) {
	r.Cmd("id:remote:"+comp, "go", "-C", comp, "test", "-run", "^TestRemote.*$", "./...").MustWait()
}
