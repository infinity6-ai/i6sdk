package cmdcli_test

import (
	"bytes"
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/cmdcli"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/spf13/cobra"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdcli(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	ctx := t.Context()
	rev, err := cliconfig.PropConfigProfile.Set(ctx, "%s", "main")
	require.NoError(t, err)
	defer rev.Close()

	t.Run("Prepare constructs root command with version and persistent flags", func(t *testing.T) {
		cmd := cmdcli.Prepare(ctx)
		require.NotNil(t, cmd)
		require.Equal(t, "i6", cmd.Use)
		require.NotEmpty(t, cmd.Version)

		// Persistent flags
		profileFlag := cmd.PersistentFlags().Lookup("profile")
		require.NotNil(t, profileFlag)
		require.Equal(t, "p", profileFlag.Shorthand)
		require.Equal(t, "main", profileFlag.DefValue)

		formatFlag := cmd.PersistentFlags().Lookup("format")
		require.NotNil(t, formatFlag)
		require.Empty(t, formatFlag.DefValue)
	})

	t.Run("Root command help documents supported environment variables", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"--help"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		out := buf.String()
		require.Contains(t, out, "ENVIRONMENT VARIABLES:")
		require.Contains(t, out, "I6_CLI_CONFIG_DIR")
		require.Contains(t, out, "I6_CLI_CONFIG_PROFILE")
		require.Contains(t, out, "I6_CLI_CONFIG_JSON")
		require.Contains(t, out, "I6_CLI_HTTP_TRACE_DIR")
		require.Contains(t, out, "I6_CLI_HTTP_EXEC")
		require.Contains(t, out, "I6_CLI_HTTP_LOG")
		require.Contains(t, out, "I6_LOGZ_NO_COLOR")
		require.Contains(t, out, "I6_LOGZ_STRUCTURED")
	})

	t.Run("Version command prints version to stdout", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"version"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Equal(t, version.Version()+"\n", buf.String())
	})

	t.Run("Config show executes through root command", func(t *testing.T) {
		cmd := cmdcli.Prepare(ctx)
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"config", "show", "--format", "quiet"})

		code := cmdcli.ExecuteWithCode(ctx, cmd)
		require.Equal(t, exitcode.Success, code)
		require.Equal(t, "main\n", buf.String())
	})

	t.Run("Whoami help executes through root command", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"whoami", "--help"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Contains(t, buf.String(), "whoami")
		require.Contains(t, buf.String(), "auth me")
	})

	t.Run("Auth status executes through root command", func(t *testing.T) {
		t.Setenv("HOME", t.TempDir())
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"auth", "status", "--format", "quiet"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Equal(t, "unauthenticated\n", buf.String())
	})

	t.Run("Tokens check executes through root command", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"tokens", "check"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Contains(t, buf.String(), "TYPE")
	})

	t.Run("Dataset keys help executes through root command", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"dataset", "keys", "--help"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Contains(t, buf.String(), "list")
		require.Contains(t, buf.String(), "create")
		require.Contains(t, buf.String(), "delete")
	})

	t.Run("Ingest help executes through root command", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		buf := new(bytes.Buffer)
		cmd.SetOut(buf)
		cmd.SetArgs([]string{"ingest", "--help"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Contains(t, buf.String(), "upload")
		require.Contains(t, buf.String(), "get-url")
		require.Contains(t, buf.String(), "summary")
	})

	t.Run("ExecuteWithCode handles errors and extracts exit code", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		cmd.AddCommand(&cobra.Command{
			Use: "fail-usage",
			RunE: func(cmd *cobra.Command, args []string) error {
				return exitcode.New(exitcode.Usage, "simulated usage error")
			},
		})

		cmd.SetArgs([]string{"fail-usage"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Usage, code)
	})

	t.Run("Unknown command returns error", func(t *testing.T) {
		cmd := cmdcli.Prepare(t.Context())
		cmd.SetArgs([]string{"nonexistent-cmd"})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.NotEqual(t, exitcode.Success, code)
	})
}

func TestUnitCompletion(t *testing.T) {
	type testScenario struct {
		shell       string
		wantKeyword string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cmd := cmdcli.Prepare(t.Context())
		outBuf := new(bytes.Buffer)
		errBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetErr(errBuf)
		cmd.SetArgs([]string{"completion", s.shell})

		code := cmdcli.ExecuteWithCode(t.Context(), cmd)
		require.Equal(t, exitcode.Success, code)
		require.Contains(t, strings.ToLower(outBuf.String()), strings.ToLower(s.wantKeyword))
	}

	t.Run("Bash completion generates valid script via Cobra built-in", func(t *testing.T) {
		check(t, testScenario{
			shell:       "bash",
			wantKeyword: "bash completion",
		})
	})

	t.Run("Zsh completion generates valid script via Cobra built-in", func(t *testing.T) {
		check(t, testScenario{
			shell:       "zsh",
			wantKeyword: "compdef",
		})
	})

	t.Run("Fish completion generates valid script via Cobra built-in", func(t *testing.T) {
		check(t, testScenario{
			shell:       "fish",
			wantKeyword: "complete",
		})
	})

	t.Run("PowerShell completion generates valid script via Cobra built-in", func(t *testing.T) {
		check(t, testScenario{
			shell:       "powershell",
			wantKeyword: "Register-ArgumentCompleter",
		})
	})
}
