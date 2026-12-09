package modedit

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestUnitModEditSetDependencyVersionContent(t *testing.T) {
	type testScenario struct {
		name          string
		initial       string
		prefix        string
		targetVersion string
		wantContains  []string
		wantNotContains []string
		wantErr       bool
		errMsg        string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got, err := SetDependencyVersionContent([]byte(s.initial), s.prefix, s.targetVersion)
		if s.wantErr {
			require.Error(t, err)
			if s.errMsg != "" {
				require.Contains(t, err.Error(), s.errMsg)
			}
			return
		}
		require.NoError(t, err)
		str := string(got)
		for _, w := range s.wantContains {
			require.Contains(t, str, w)
		}
		for _, nw := range s.wantNotContains {
			require.NotContains(t, str, nw)
		}
	}

	t.Run("Updates single matching direct dependency", func(t *testing.T) {
		initial := `module testmod

go 1.26.1

require (
	github.com/infinity6-ai/i6sdk/versionz v0.0.48
	github.com/stretchr/testify v1.12.1
)
`
		check(t, testScenario{
			initial:       initial,
			prefix:        "github.com/infinity6-ai/i6sdk",
			targetVersion: "v0.0.50",
			wantContains: []string{
				"github.com/infinity6-ai/i6sdk/versionz v0.0.50",
				"github.com/stretchr/testify v1.12.1",
			},
			wantNotContains: []string{
				"v0.0.48",
			},
		})
	})

	t.Run("Updates multiple matching dependencies with trailing slash in prefix", func(t *testing.T) {
		initial := `module testmod

go 1.26.1

require (
	github.com/infinity6-ai/gox/commonz v0.0.94
	github.com/infinity6-ai/gox/httpz v0.0.94
	github.com/spf13/cobra v1.10.2
)
`
		check(t, testScenario{
			initial:       initial,
			prefix:        "github.com/infinity6-ai/gox/",
			targetVersion: "v0.0.95",
			wantContains: []string{
				"github.com/infinity6-ai/gox/commonz v0.0.95",
				"github.com/infinity6-ai/gox/httpz v0.0.95",
				"github.com/spf13/cobra v1.10.2",
			},
			wantNotContains: []string{
				"v0.0.94",
			},
		})
	})

	t.Run("Updates indirect dependency matching prefix", func(t *testing.T) {
		initial := `module testmod

go 1.26.1

require (
	github.com/infinity6-ai/i6sdk/versionz v0.0.48 // indirect
)
`
		check(t, testScenario{
			initial:       initial,
			prefix:        "github.com/infinity6-ai/i6sdk",
			targetVersion: "v0.0.50",
			wantContains: []string{
				"github.com/infinity6-ai/i6sdk/versionz v0.0.50",
			},
		})
	})

	t.Run("Fails on empty input content", func(t *testing.T) {
		check(t, testScenario{
			initial:       "",
			prefix:        "github.com/infinity6-ai/i6sdk",
			targetVersion: "v0.0.50",
			wantErr:       true,
			errMsg:        "go.mod content cannot be empty",
		})
	})

	t.Run("Fails on empty prefix", func(t *testing.T) {
		check(t, testScenario{
			initial:       "module test\n\ngo 1.26.1\n",
			prefix:        "  ",
			targetVersion: "v0.0.50",
			wantErr:       true,
			errMsg:        "module prefix is required",
		})
	})

	t.Run("Fails on empty target version", func(t *testing.T) {
		check(t, testScenario{
			initial:       "module test\n\ngo 1.26.1\n",
			prefix:        "github.com/infinity6-ai/i6sdk",
			targetVersion: "",
			wantErr:       true,
			errMsg:        "target version is required",
		})
	})
}

func TestUnitModEditSetDependencyVersionFile(t *testing.T) {
	tmpDir := t.TempDir()
	goModPath := filepath.Join(tmpDir, "go.mod")

	initial := `module testmod

go 1.26.1

require (
	github.com/infinity6-ai/i6sdk/versionz v0.0.48
	github.com/infinity6-ai/i6sdk/sdkcorez v0.0.48
	github.com/spf13/cobra v1.10.2
)
`
	require.NoError(t, os.WriteFile(goModPath, []byte(initial), 0o644))

	err := SetDependencyVersion(goModPath, "github.com/infinity6-ai/i6sdk", "v0.0.50")
	require.NoError(t, err)

	updatedBytes, err := os.ReadFile(goModPath)
	require.NoError(t, err)
	updated := string(updatedBytes)

	require.Contains(t, updated, "github.com/infinity6-ai/i6sdk/versionz v0.0.50")
	require.Contains(t, updated, "github.com/infinity6-ai/i6sdk/sdkcorez v0.0.50")
	require.Contains(t, updated, "github.com/spf13/cobra v1.10.2")
	require.NotContains(t, updated, "v0.0.48")

	nonExistent := filepath.Join(tmpDir, "doesnotexist", "go.mod")
	err = SetDependencyVersion(nonExistent, "github.com/infinity6-ai/i6sdk", "v0.0.50")
	require.Error(t, err)
}
