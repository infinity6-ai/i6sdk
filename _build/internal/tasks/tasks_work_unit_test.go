package tasks

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksWorkInit(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	tmpDir := t.TempDir()

	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "go.mod"), []byte("module example.com/root\n\ngo 1.22\n"), 0o644))
	for _, mod := range []string{"mod1", "mod2"} {
		dir := filepath.Join(tmpDir, mod)
		require.NoError(t, os.MkdirAll(dir, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(dir, "go.mod"), []byte("module example.com/"+mod+"\n\ngo 1.22\n"), 0o644))
	}

	type testScenario struct {
		components []string
		wantInWork []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		r := execllel.New(ctx, execllel.Options{
			SuppressLifecycleLog: true,
		})
		defer func() {
			_ = r.Close()
		}()

		require.NotPanics(t, func() {
			WorkInit(r, tmpDir, s.components...)
		})

		content, err := os.ReadFile(filepath.Join(tmpDir, "go.work"))
		require.NoError(t, err)

		workStr := string(content)
		for _, want := range s.wantInWork {
			require.True(t, strings.Contains(workStr, want), "expected %s in go.work", want)
		}
	}

	t.Run("Initializes go.work with provided components", func(t *testing.T) {
		check(t, testScenario{
			components: []string{"mod1", "mod2"},
			wantInWork: []string{".", "./mod1", "./mod2"},
		})
	})
}
