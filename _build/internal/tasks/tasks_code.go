package tasks

import (
	"os"
	"path/filepath"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/shs/shsos"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
)

// Clean removes target and dist build artifacts for a component (or root).
func Clean(r *execllel.Runner, comp string, repoDirOpt ...string) {
	repoDir := "."
	if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
		repoDir = repoDirOpt[0]
	}
	targetDir := filepath.Join(repoDir, comp)
	if comp == "." || comp == "" {
		targetDir = repoDir
	}
	shsos.Clean.Cmd(r, "id:clean:"+comp, "-C", targetDir, "target", "dist").MustWait()
}

// Tidy runs `go mod tidy` inside the component directory (or root with LocalGitEnv if comp is ".").
func Tidy(r *execllel.Runner, comp string, repoDirOpt ...string) {
	repoDir := "."
	if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
		repoDir = repoDirOpt[0]
	}
	if comp == "." || comp == "" {
		r.Push(r.Command("id:tidy:root", "go", "mod", "tidy").WithDir(repoDir).WithEnv(LocalGitEnv(repoDir)...)).MustWait()
		return
	}
	r.Push(r.Command("id:tidy:"+comp, "go", "-C", comp, "mod", "tidy").WithEnv(LocalGitEnv(repoDir)...)).MustWait()
}

// Lint runs `go vet` inside the component directory (or _build packages for root).
func Lint(r *execllel.Runner, comp string, repoDirOpt ...string) {
	if comp == "." || comp == "" {
		repoDir := "."
		if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
			repoDir = repoDirOpt[0]
		}
		r.Push(r.Command("id:lint:root", "go", "vet", "./_build", "./_build/internal/...").WithDir(repoDir)).MustWait()
		return
	}
	r.Cmd("id:lint:"+comp, "go", "-C", comp, "vet", "./...").MustWait()
}

// Fmt runs `go fmt` inside the component directory (or gofmt for root).
func Fmt(r *execllel.Runner, comp string, repoDirOpt ...string) {
	if comp == "." || comp == "" {
		repoDir := "."
		if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
			repoDir = repoDirOpt[0]
		}
		r.Push(r.Command("id:fmt:root", "gofmt", "-w", "_build", "tools.go").WithDir(repoDir)).MustWait()
		return
	}
	r.Cmd("id:fmt:"+comp, "go", "-C", comp, "fmt", "./...").MustWait()
}

// Codegen runs `go generate ./...` inside the component directory (or all components in topological order if comp is "." or "").
func Codegen(r *execllel.Runner, comp string, repoDirOpt ...string) {
	repoDir := "."
	if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
		repoDir = repoDirOpt[0]
	}
	if comp == "." || comp == "" {
		for _, c := range comps.Names() {
			compDir := filepath.Join(repoDir, c)
			if _, err := os.Stat(compDir); err == nil {
				r.Cmd("id:codegen:"+c, "go", "-C", compDir, "generate", "./...").MustWait()
			}
		}
		return
	}
	compDir := filepath.Join(repoDir, comp)
	r.Cmd("id:codegen:"+comp, "go", "-C", compDir, "generate", "./...").MustWait()
}
