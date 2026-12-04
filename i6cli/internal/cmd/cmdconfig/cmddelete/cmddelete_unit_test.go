package cmddelete_test

import (
	"bytes"
	"os"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdconfig/cmddelete"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdDelete(t *testing.T) {
	type testScenario struct {
		args        []string
		profileFlag string
		createFirst string
		wantErrCode int
		wantOutput  string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		if s.createFirst != "" {
			_, err := cliconfig.EnsureProfileDir(s.createFirst, ctx)
			require.NoError(t, err)
		}

		cmd := cmddelete.New(ctx)
		cmd.PersistentFlags().String("profile", s.profileFlag, "Profile")
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs(s.args)

		execErr := cmd.ExecuteContext(ctx)
		if s.wantErrCode != 0 {
			require.Error(t, execErr)
			require.Equal(t, s.wantErrCode, exitcode.Code(execErr))
			return
		}
		require.NoError(t, execErr)

		if s.wantOutput != "" {
			require.Contains(t, outBuf.String(), s.wantOutput)
		}

		targetProfile := ""
		if len(s.args) > 0 && s.args[0] != "" && s.args[0] != "-f" && s.args[0] != "--force" {
			targetProfile = s.args[0]
		} else if s.profileFlag != "" {
			targetProfile = s.profileFlag
		}
		if targetProfile != "" {
			pDir, err := cliconfig.ResolveProfileDir(targetProfile, ctx)
			require.NoError(t, err)
			_, statErr := os.Stat(pDir)
			require.True(t, os.IsNotExist(statErr))
		}
	}

	t.Run("Deletes specified profile via argument", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{"staging-prof"},
			createFirst: "staging-prof",
			wantOutput:  "Deleted profile \"staging-prof\"",
		})
	})

	t.Run("Deletes specified profile via --profile flag", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{},
			profileFlag: "staging-prof",
			createFirst: "staging-prof",
			wantOutput:  "Deleted profile \"staging-prof\"",
		})
	})

	t.Run("Fails deleting non-existent profile", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{"no-such-profile"},
			wantErrCode: exitcode.Usage,
		})
	})

	t.Run("Fails deleting default main profile without force", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{"main"},
			createFirst: "main",
			wantErrCode: exitcode.Usage,
		})
	})

	t.Run("Deletes default main profile with --force", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{"main", "--force"},
			createFirst: "main",
			wantOutput:  "Deleted profile \"main\"",
		})
	})

	t.Run("Fails without profile argument or flag", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{},
			profileFlag: "",
			wantErrCode: exitcode.Usage,
		})
	})
}
