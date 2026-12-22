package cmdstatecache_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdstatecache"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdStatecache(t *testing.T) {
	cmd := cmdstatecache.New(t.Context())
	require.Equal(t, "statecache", cmd.Use)
	require.NotEmpty(t, cmd.Commands())

	hasGetSqlite := false
	for _, c := range cmd.Commands() {
		if c.Name() == "get-sqlite" {
			hasGetSqlite = true
			break
		}
	}
	require.True(t, hasGetSqlite, "expected 'get-sqlite' subcommand under 'statecache'")
}
