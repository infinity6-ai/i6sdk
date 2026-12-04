package cmdsdkdocs_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkdocs/cmdsdkdocs"
	"github.com/infinity6-ai/i6sdk/sdkdocs/version"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdSdkDocsPrepare(t *testing.T) {
	ctx := context.Background()
	cmd := cmdsdkdocs.Prepare(ctx)
	require.NotNil(t, cmd)
	require.Equal(t, "sdkdocs", cmd.Use)
	require.Equal(t, version.Version(), cmd.Version)

	subcommands := cmd.Commands()
	require.NotEmpty(t, subcommands)

	names := make(map[string]bool)
	for _, c := range subcommands {
		names[c.Name()] = true
	}
	require.True(t, names["version"])
	require.True(t, names["server"])
}
