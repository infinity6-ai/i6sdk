package cmdsdkgo_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/cmdsdkgo"
	"github.com/infinity6-ai/i6sdk/sdkgov2/version"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdSdkGoPrepare(t *testing.T) {
	ctx := context.Background()

	type testScenario struct {
		wantUse     string
		wantVersion string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cmd := cmdsdkgo.Prepare(ctx)
		require.NotNil(t, cmd)
		require.Equal(t, s.wantUse, cmd.Use)
		require.Equal(t, s.wantVersion, cmd.Version)

		subcommands := cmd.Commands()
		require.NotEmpty(t, subcommands)

		hasVersion := false
		for _, c := range subcommands {
			if c.Name() == "version" {
				hasVersion = true
			}
		}
		require.True(t, hasVersion)
	}

	t.Run("Prepare returns root command with expected use and version subcommand", func(t *testing.T) {
		check(t, testScenario{
			wantUse:     "sdkgov2",
			wantVersion: version.Version(),
		})
	})
}
