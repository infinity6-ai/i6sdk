package tasks

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestUnitTasksSetCompManifestVersion(t *testing.T) {
	t.Parallel()

	type testScenario struct {
		comp       string
		version    string
		setupFiles map[string]string // filename -> content
		wantFiles  map[string]string // filename -> expected content substring
		wantErr    bool
		errMsg     string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir := t.TempDir()
		for name, content := range s.setupFiles {
			require.NoError(t, os.WriteFile(filepath.Join(tmpDir, name), []byte(content), 0o644))
		}

		err := SetCompManifestVersion(tmpDir, s.comp, s.version)
		if s.wantErr {
			require.Error(t, err)
			if s.errMsg != "" {
				require.Contains(t, err.Error(), s.errMsg)
			}
			return
		}
		require.NoError(t, err)

		for name, wantSubstring := range s.wantFiles {
			got, err := os.ReadFile(filepath.Join(tmpDir, name))
			require.NoError(t, err)
			require.Contains(t, string(got), wantSubstring)
		}
	}

	t.Run("Sets sdkpy pyproject.toml version", func(t *testing.T) {
		check(t, testScenario{
			comp:    "sdkpy",
			version: "v1.2.3",
			setupFiles: map[string]string{
				"pyproject.toml": "[project]\nname = \"pkg\"\nversion = \"0.0.1\"\n",
			},
			wantFiles: map[string]string{
				"pyproject.toml": `version = "1.2.3"`,
			},
		})
	})

	t.Run("Sets sdkweb package.json version", func(t *testing.T) {
		check(t, testScenario{
			comp:    "sdkweb",
			version: "v4.5.6",
			setupFiles: map[string]string{
				"package.json": `{"name": "pkg", "version": "0.0.1"}`,
			},
			wantFiles: map[string]string{
				"package.json": `"version": "4.5.6"`,
			},
		})
	})

	t.Run("Ignores sdkpy if pyproject.toml is missing", func(t *testing.T) {
		check(t, testScenario{
			comp:    "sdkpy",
			version: "v1.2.3",
		})
	})

	t.Run("Ignores sdkweb if package.json is missing", func(t *testing.T) {
		check(t, testScenario{
			comp:    "sdkweb",
			version: "v4.5.6",
		})
	})

	t.Run("Ignores unknown components", func(t *testing.T) {
		check(t, testScenario{
			comp:    "sdkcorez",
			version: "v1.2.3",
		})
	})
}
