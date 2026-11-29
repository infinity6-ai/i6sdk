package clipartitions_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/stretchr/testify/require"
)

func TestUnitResolve(t *testing.T) {
	t.Run("Parses ampersand separated string", func(t *testing.T) {
		res, err := clipartitions.Resolve([]string{"store_id=1&version=v1"}, "")
		require.NoError(t, err)
		require.Equal(t, map[string]string{
			"store_id": "1",
			"version":  "v1",
		}, res)
	})

	t.Run("Merges multiple repeated flags", func(t *testing.T) {
		res, err := clipartitions.Resolve([]string{"store_id=1", "version=v2&region=us"}, "")
		require.NoError(t, err)
		require.Equal(t, map[string]string{
			"store_id": "1",
			"version":  "v2",
			"region":   "us",
		}, res)
	})

	t.Run("Merges JSON base with flag overrides", func(t *testing.T) {
		res, err := clipartitions.Resolve([]string{"store_id=2"}, `{"store_id":"1","version":"v1"}`)
		require.NoError(t, err)
		require.Equal(t, map[string]string{
			"store_id": "2",
			"version":  "v1",
		}, res)
	})

	t.Run("Reads @filepath JSON", func(t *testing.T) {
		tmpFile := filepath.Join(t.TempDir(), "parts.json")
		require.NoError(t, os.WriteFile(tmpFile, []byte(`{"tenant_id":"t1","store_id":"42"}`), 0o600))

		res, err := clipartitions.Resolve(nil, "@"+tmpFile)
		require.NoError(t, err)
		require.Equal(t, map[string]string{
			"tenant_id": "t1",
			"store_id":  "42",
		}, res)
	})

	t.Run("Falls back to I6_CLI_PARTITIONS environment variable", func(t *testing.T) {
		t.Setenv("I6_CLI_PARTITIONS", "store_id=99&env=prod")
		res, err := clipartitions.Resolve(nil, "")
		require.NoError(t, err)
		require.Equal(t, map[string]string{
			"store_id": "99",
			"env":      "prod",
		}, res)
	})
}
