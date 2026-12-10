package tasks

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksDispatch(t *testing.T) {
	t.Parallel()
	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	tmpDir := t.TempDir()
	for _, comp := range comps.Names() {
		require.NoError(t, os.MkdirAll(filepath.Join(tmpDir, comp), 0o755))
	}

	type testScenario struct {
		args    []string
		wantErr bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.wantErr {
			require.Panics(t, func() {
				Dispatch(r, tmpDir, s.args)
			})
			return
		}
		require.NotPanics(t, func() {
			Dispatch(r, tmpDir, s.args)
		})
	}

	t.Run("Dispatches pwd successfully across all components", func(t *testing.T) {
		check(t, testScenario{
			args: []string{"pwd"},
		})
	})

	t.Run("Empty args returns without error", func(t *testing.T) {
		check(t, testScenario{
			args: []string{},
		})
	})
}
