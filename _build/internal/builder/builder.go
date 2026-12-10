package builder

import (
	"github.com/infinity6-ai/execllel/pipellel"
)

// Register configures all pipeline targets, dependency graphs, and CLI command groups.
func Register(hub *pipellel.Hub, repoDirOpt ...string) {
	repoDir := "."
	if len(repoDirOpt) > 0 && repoDirOpt[0] != "" {
		repoDir = repoDirOpt[0]
	}

	cc := registerComps(hub, repoDir)
	registerRoot(hub, repoDir, cc)
	registerRelease(hub, repoDir, cc)
	registerGroups(hub, repoDir)
}
