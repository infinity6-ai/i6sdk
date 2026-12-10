package builder

import (
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/stretchr/testify/require"
)

// repoRoot resolves the repository root relative to this test file.
func repoRoot(t *testing.T) string {
	t.Helper()
	root, err := filepath.Abs("../../..")
	require.NoError(t, err)
	return root
}

func TestUnitBuilderRegistration(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	rootTargets := []string{
		"clean", "tidy", "lint", "fmt", "codegen",
		"update", "local-release", "work-init", "version", "version-inc",
		"test", "test-source", "test-unit", "test-web", "test-remote",
		"dispatch", "bundle", "verify",
		"tidy-root", "lint-root", "fmt-root", "test-root",
	}

	for _, target := range rootTargets {
		p, exists := hub.Get(target)
		require.True(t, exists, "missing root target: %s", target)
		require.Nil(t, p.Group, "root target %s should not have a group", target)
	}
}

func TestUnitBuilderComponentPipes(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	for _, c := range comps.All() {
		comp := c.Name
		expectedPipes := []string{
			"comp-" + comp + "-clean",
			"comp-" + comp + "-tidy",
			"comp-" + comp + "-lint",
			"comp-" + comp + "-fmt",
			"comp-" + comp + "-codegen",
			"comp-" + comp + "-version",
			"comp-" + comp + "-update",
			"comp-" + comp + "-local-release",
			"comp-" + comp + "-test-source",
			"comp-" + comp + "-test-unit",
			"comp-" + comp + "-test-remote",
			"comp-" + comp + "-test",
		}

		for _, pipeName := range expectedPipes {
			p, exists := hub.Get(pipeName)
			require.True(t, exists, "missing pipe: %s", pipeName)
			require.NotNil(t, p.Group, "pipe %s must have a group", pipeName)
			require.Equal(t, comp, p.Group.Name)
		}

		// Web tests
		if comps.HasWebTest(comp) {
			_, exists := hub.Get("comp-" + comp + "-test-web")
			require.True(t, exists, "expected %s to have test-web", comp)
		}

		// Script tests
		if comps.HasTestScript(root, comp) {
			_, exists := hub.Get("comp-" + comp + "-test-script")
			require.True(t, exists, "expected %s to have test-script", comp)
		}

		// Bundlers
		if comps.HasBundle(comp) {
			_, exists := hub.Get("comp-" + comp + "-bundle")
			require.True(t, exists, "expected %s to have bundle", comp)
		}
	}
}
