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

	t.Run("Dynamically calls user-auth-me endpoint", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-test-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().StringP("profile", "p", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me",
			"-p", profile,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "USER ID")
		require.Contains(t, out, "u-call-test-123")
		require.Contains(t, out, "EMAIL REDACTED")
		require.Contains(t, out, "t***r@example.com")
	})

	t.Run("Works with run alias and merges repeated query flags with ampersands", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "call-alias-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().StringP("profile", "p", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"user-auth-me",
			"-p", profile,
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
}
