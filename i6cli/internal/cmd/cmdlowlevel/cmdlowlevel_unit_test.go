package cmdlowlevel_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdlowlevel"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdLowlevel(t *testing.T) {
	cmd := cmdlowlevel.New(t.Context())
	require.Equal(t, "lowlevel", cmd.Use)
	require.Contains(t, cmd.Short, "[LOWLEVEL]")
	require.NotEmpty(t, cmd.Commands())

	expected := map[string]bool{
		"infer":      false,
		"dash":       false,
		"cache":      false,
		"statecache": false,
	}

	for _, c := range cmd.Commands() {
		if _, ok := expected[c.Name()]; ok {
			expected[c.Name()] = true
		}
	}

	for name, found := range expected {
		require.True(t, found, "expected subcommand '%s' under 'lowlevel'", name)
	}
}
