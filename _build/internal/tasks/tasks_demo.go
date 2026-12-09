package tasks

import (
	"path/filepath"

	"github.com/infinity6-ai/execllel/execllel"
)

// InferDemo executes the Python inference demo web server.
func InferDemo(r *execllel.Runner, repoDir string, args []string) {
	if repoDir == "" {
		repoDir = "."
	}
	demoScript := filepath.Join(repoDir, "sdkweb", "src", "site", "infer-demo", "serve.py")
	cmdArgs := append([]string{"python3", demoScript}, args...)
	r.Push(r.Command("id:infer-demo", cmdArgs...).WithDir(repoDir)).MustWait()
}
