package cmdunset_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdconfig/cmdunset"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdUnset(t *testing.T) {
	type testScenario struct {
		args        []string
		profileFlag string
		initialCfg  *cliconfig.Config
		wantErrCode int
		wantOutput  string
		assertCheck func(t *testing.T, cfg *cliconfig.Config)
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		profile := "main"
		if s.profileFlag != "" {
			profile = s.profileFlag
		}

		if s.initialCfg != nil {
			require.NoError(t, cliconfig.SaveConfig(profile, s.initialCfg, ctx))
		}

		cmd := cmdunset.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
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

		if s.assertCheck != nil {
			cfg, err := cliconfig.ResolveConfig(profile, ctx)
			require.NoError(t, err)
			s.assertCheck(t, cfg)
		}
	}

	t.Run("Unsets default_dataset successfully", func(t *testing.T) {
		check(t, testScenario{
			args: []string{"default_dataset"},
			initialCfg: &cliconfig.Config{
				DefaultDataset: "orig-ds",
			},
			wantOutput: "Unset default_dataset",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.DefaultDataset)
			},
		})
	})

	t.Run("Unsets dataset alias on custom profile", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{"dataset"},
			profileFlag: "staging",
			initialCfg: &cliconfig.Config{
				DefaultDataset: "staging-ds",
			},
			wantOutput: "Unset dataset (profile: staging)",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.DefaultDataset)
			},
		})
	})

	t.Run("Unsets box clearing service endpoints", func(t *testing.T) {
		check(t, testScenario{
			args: []string{"box"},
			initialCfg: &cliconfig.Config{
				UserzUrl:    "https://auth.custom",
				DecsuiteUrl: "https://lake.custom",
				TfinferUrl:  "https://tf.custom",
			},
			wantOutput: "Unset box",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.UserzUrl)
				require.Empty(t, cfg.DecsuiteUrl)
				require.Empty(t, cfg.TfinferUrl)
			},
		})
	})

	t.Run("Fails for unknown key", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{"non_existent_key"},
			wantErrCode: exitcode.Usage,
		})
	})

	t.Run("Fails without args", func(t *testing.T) {
		check(t, testScenario{
			args:        []string{},
			wantErrCode: exitcode.General,
		})
	})
}
