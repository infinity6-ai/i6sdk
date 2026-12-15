package cmdcache_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdcache"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdCache(t *testing.T) {
	cmd := cmdcache.New(t.Context())
	require.Equal(t, "cache", cmd.Use)
	require.NotEmpty(t, cmd.Commands())

	hasWipe := false
	for _, c := range cmd.Commands() {
		if c.Name() == "wipe" {
			hasWipe = true
			break
		}
	}
	require.True(t, hasWipe, "expected 'wipe' subcommand under 'cache'")
}
