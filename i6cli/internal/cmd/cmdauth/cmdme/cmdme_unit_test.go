package cmdme_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdauth/cmdme"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdAuthMe(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/userz/auth/me" {
			// Require the injected authorization token
			if r.Header.Get("Authorization") != "Bearer valid.session.jwt" {
				w.WriteHeader(http.StatusUnauthorized)
				return
			}
			resp := &userapiauthme.RespPayload{
				UserId:        "usr_me_777",
				EmailRedacted: "t***r@example.com",
				Providers:     []string{"google"},
				CreatedAt:     1736935200000,
			}
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_ = json.NewEncoder(w).Encode(resp)
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	setupClient := func(t *testing.T, ctx context.Context, profile string, setToken bool) {
		t.Helper()
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl: srv.URL,
		}, ctx))

		if setToken {
			cli, err := cliconfig.NewLegacyClient(profile, ctx)
			require.NoError(t, err)
			err = cli.Tokens().SetUserToken(ctx, &tokens.UserToken{
				UserId:          "usr_me_777",
				UserAccessToken: "valid.session.jwt",
			})
			require.NoError(t, err)
		}
	}

	t.Run("Displays profile metadata in table format", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "me-table-profile"
		setupClient(t, ctx, profile, true)

		cmd := cmdme.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "usr_me_777")
		require.Contains(t, out, "t***r@example.com")
		require.Contains(t, out, "google")
	})

	t.Run("Displays profile metadata in json format", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "me-json-profile"
		setupClient(t, ctx, profile, true)

		cmd := cmdme.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "json", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--format", "json"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"user_id": "usr_me_777"`)
		require.Contains(t, out, `"email_redacted": "t***r@example.com"`)
	})

	t.Run("Displays user id in quiet format", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "me-quiet-profile"
		setupClient(t, ctx, profile, true)

		cmd := cmdme.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "quiet", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--format", "quiet"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		require.Equal(t, "usr_me_777\n", outBuf.String())
	})

	t.Run("Fails if unauthenticated", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "me-unauth-profile"
		setupClient(t, ctx, profile, false) // Do not set token

		cmd := cmdme.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Equal(t, exitcode.Auth, exitcode.Code(err))
		require.Contains(t, err.Error(), "no active user session found")
	})

	t.Run("Whoami alias top level command works identically", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "whoami-profile"
		setupClient(t, ctx, profile, true)

		cmd := cmdme.NewWhoami(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "quiet", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--format", "quiet"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		require.Equal(t, "usr_me_777\n", outBuf.String())
	})
}
