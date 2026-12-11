package cmdcall_test

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdcall"
	"github.com/stretchr/testify/require"
)

func TestUnitApisCall(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/api/userz/auth/me" {
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"user_id":"u-call-test-123","email_redacted":"t***r@example.com"}`))
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Dynamically calls user-auth-me-get endpoint with default json format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-test-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me-get",
			"--profile", profile,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"user_id": "u-call-test-123"`)
		require.Contains(t, out, `"email_redacted": "t***r@example.com"`)
	})

	t.Run("Explicit --format table outputs tabular view", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-table-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me-get",
			"--profile", profile,
			"--format", "table",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "USER ID")
		require.Contains(t, out, "u-call-test-123")
		require.Contains(t, out, "EMAIL REDACTED")
		require.Contains(t, out, "t***r@example.com")
	})

	t.Run("Merges repeated query flags with ampersands", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-alias-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me-get",
			"--profile", profile,
			"--headers", "X-A=1&X-B=2",
			"--headers", "X-C=3",
			"--query-json", `{"page": "1"}`,
			"--query", "limit=10&sort=asc",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "u-call-test-123")
	})

	t.Run("Invokes API with --req-json composite object", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-reqjson-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me-get",
			"--profile", profile,
			"--req-json", `{"headers": {"authorization": "test"}}`,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "u-call-test-123")
	})

	t.Run("Fails when --req-json is used with other request flags", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-conflict-profile"

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me-get",
			"--profile", profile,
			"--req-json", `{"headers": {}}`,
			"--body", `{"locale":"en"}`,
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "mutually exclusive")
	})
}
