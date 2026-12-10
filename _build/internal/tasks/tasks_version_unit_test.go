package tasks

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestUnitTasksVersion(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()
	verDir := filepath.Join(tmpDir, "versionz", "version")
	require.NoError(t, os.MkdirAll(verDir, 0o755))

	versionFile := filepath.Join(verDir, "version.go")
	initialContent := `package version

func Version() string {
	return "v0.0.42"
}
`
	require.NoError(t, os.WriteFile(versionFile, []byte(initialContent), 0o644))

	type testScenario struct {
		wantCurrent   string
		wantIncrement string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cur := Version(tmpDir)
		require.Equal(t, s.wantCurrent, cur)

		inc := VersionInc(tmpDir)
		require.Equal(t, s.wantIncrement, inc)

		after := Version(tmpDir)
		require.Equal(t, s.wantIncrement, after)
	}

	t.Run("Reads and increments version correctly", func(t *testing.T) {
		check(t, testScenario{
			wantCurrent:   "v0.0.42",
			wantIncrement: "v0.0.43",
		})
	})
}
