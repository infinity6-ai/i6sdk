package tasks

import (
	"fmt"
	"path/filepath"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
)

// Dispatch executes a command across all 14 component directories in topological DAG order.
func Dispatch(r *execllel.Runner, repoDir string, args []string) {
	if repoDir == "" {
		repoDir = "."
	}
	if len(args) == 0 {
		return
	}

	for _, comp := range comps.Names() {
		compDir := filepath.Join(repoDir, comp)
		taskID := fmt.Sprintf("id:dispatch:%s", comp)
		r.Push(r.Command(taskID, args...).WithDir(compDir)).MustWait()
	}
}
