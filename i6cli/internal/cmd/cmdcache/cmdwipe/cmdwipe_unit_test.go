package cmdwipe_test

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdcache/cmdwipe"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdWipe(t *testing.T) {
	type testScenario struct {
		profile    string
		createFile bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		profile := s.profile
		if profile == "" {
			profile = "main"
		}

		cacheDir, err := cliconfig.ResolveCacheDir(profile, ctx)
		require.NoError(t, err)

		var testFile string
		if s.createFile {
			require.NoError(t, os.MkdirAll(cacheDir, 0755))
			testFile = filepath.Join(cacheDir, "sample-cache.txt")
			require.NoError(t, os.WriteFile(testFile, []byte("data"), 0644))
			require.FileExists(t, testFile)
		}

		cmd := cmdwipe.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)
		require.Contains(t, outBuf.String(), "Successfully wiped local cache")

		if s.createFile {
			require.NoFileExists(t, testFile)
		}
	}

	t.Run("Wipes existing profile cache directory", func(t *testing.T) {
		check(t, testScenario{
			profile:    "main",
			createFile: true,
		})
	})

	t.Run("Wipes empty or non-existent profile cache directory", func(t *testing.T) {
		check(t, testScenario{
			profile:    "empty-prof",
			createFile: false,
		})
	})
}
