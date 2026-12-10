package tasks

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksEdgeBranchCheck(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()

	runGit := func(args ...string) {
		res := execz.Cmd("git", args...).Dir(tmpDir).Run()
		require.True(t, res.IsSuccess(), res.StderrString())
	}

	runGit("init", "-q", "-b", "feature-xyz")
	runGit("config", "user.name", "Test")
	runGit("config", "user.email", "test@test.local")
	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "README.md"), []byte("# test\n"), 0o644))
	runGit("add", "README.md")
	runGit("commit", "-m", "init")

	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	err := ReleaseEdge(r, tmpDir)
	require.Error(t, err)
	require.Contains(t, err.Error(), "edge-release must be run from the 'main' branch")
}
