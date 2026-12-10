package tasks

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
)

// WorkInit cleanly removes existing go.work files and generates a new go.work containing . and all components.
func WorkInit(r *execllel.Runner, repoDir string, compNames ...string) {
	if repoDir == "" {
		repoDir = "."
	}
	if len(compNames) == 0 {
		compNames = comps.Names()
	}

	if err := os.Remove(filepath.Join(repoDir, "go.work")); err != nil && !os.IsNotExist(err) {
		panic(fmt.Errorf("failed removing go.work: %w", err))
	}
	if err := os.Remove(filepath.Join(repoDir, "go.work.sum")); err != nil && !os.IsNotExist(err) {
		panic(fmt.Errorf("failed removing go.work.sum: %w", err))
	}

	args := []string{"go", "work", "init", "."}
	for _, name := range compNames {
		args = append(args, "./"+name)
	}

	r.Push(r.Command("id:work-init", args...).WithDir(repoDir).WithEnv("GOWORK=off")).MustWait()
}
