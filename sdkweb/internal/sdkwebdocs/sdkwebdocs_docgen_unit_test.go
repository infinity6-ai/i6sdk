package sdkwebdocs_test

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestUnitDocgen(t *testing.T) {
	type testScenario struct {
		dtsPath      string
		expectedJSON string
	}

	docgenScript := filepath.Join("..", "..", "docgen.mjs")

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		outPath := filepath.Join(t.TempDir(), "sdk.json")
		cmd := exec.Command("node", docgenScript, "--dts", s.dtsPath, "--out", outPath)
		output, err := cmd.CombinedOutput()
		require.NoError(t, err, "unexpected error running docgen: %s", string(output))

		actualBytes, err := os.ReadFile(outPath)
		require.NoError(t, err)

		expectedBytes, err := os.ReadFile(s.expectedJSON)
		require.NoError(t, err)

		require.JSONEq(t, string(expectedBytes), string(actualBytes))
	}

	t.Run("Valid fixture generates expected JSON", func(t *testing.T) {
		check(t, testScenario{
			dtsPath:      filepath.Join("testdata", "docgen_fixture.d.ts"),
			expectedJSON: filepath.Join("testdata", "docgen_expected.json"),
		})
	})
}
