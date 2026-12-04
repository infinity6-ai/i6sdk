package cmdbeta_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdbeta"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdBeta(t *testing.T) {
	t.Run("Beta root displays apis and funcs commands", func(t *testing.T) {
		cmd := cmdbeta.New(t.Context())
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--help"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "apis")
		require.Contains(t, out, "funcs")
	})

	t.Run("Beta funcs displays all capability groups", func(t *testing.T) {
		cmd := cmdbeta.New(t.Context())
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"funcs", "--help"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "auth")
		require.Contains(t, out, "dash")
		require.Contains(t, out, "infer")
		require.Contains(t, out, "ingest")
		require.Contains(t, out, "tokens")
		require.Contains(t, out, "relevance")
	})

	t.Run("Beta funcs infer run sample returns valid JSON", func(t *testing.T) {
		cmd := cmdbeta.New(t.Context())
		cmd.PersistentFlags().String("profile", "", "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"funcs", "infer", "run", "sample"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"model_name"`)
		require.Contains(t, out, `"dataset"`)
	})

	t.Run("Beta funcs auth sign-out executes without dataset", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "beta-auth-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{}, ctx))

		cmd := cmdbeta.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"funcs", "auth", "sign-out", "--profile", profile, "--format", "json"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"ok": true`)
	})

	t.Run("Beta apis displays all microservice groups", func(t *testing.T) {
		cmd := cmdbeta.New(t.Context())
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"apis", "--help"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user")
		require.Contains(t, out, "dataset")
		require.Contains(t, out, "ingest")
		require.Contains(t, out, "pipe")
		require.Contains(t, out, "tf")
	})

	t.Run("Beta apis user auth-me describe displays metadata", func(t *testing.T) {
		cmd := cmdbeta.New(t.Context())
		cmd.PersistentFlags().String("profile", "", "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"apis", "user", "auth-me", "describe"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user-auth-me")
		require.Contains(t, out, "/api/userz/auth/me")
		require.Contains(t, out, "userz")
	})

	t.Run("Beta apis user auth-me sample returns request template", func(t *testing.T) {
		cmd := cmdbeta.New(t.Context())
		cmd.PersistentFlags().String("profile", "", "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"apis", "user", "auth-me", "sample"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "authorization")
	})
}
