package cmdraw_test

import (
	"bytes"
	"crypto/ed25519"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefresh"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapitokencheck"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdtokens/cmdraw"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdRaw(t *testing.T) {
	var privKeyB64 string
	for {
		_, priv, err := ed25519.GenerateKey(nil)
		require.NoError(t, err)
		privKeyB64 = base64.RawURLEncoding.EncodeToString(priv.Seed())
		if !strings.HasPrefix(privKeyB64, "-") {
			break
		}
	}

	t.Run("Raw check calls server statelessly and displays diagnostics", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/userz/token/check" {
				w.Header().Set("Content-Type", "application/json")
				resp := &userapitokencheck.RespPayload{
					Valid:     true,
					TokenKind: "dataset_access_token",
					Summary:   "Valid bearer token",
					Diagnostics: userapitokencheck.Diagnostics{
						Dataset:              "stateless-ds",
						TimeRemainingSeconds: 600,
					},
				}
				_ = json.NewEncoder(w).Encode(resp)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "raw-prof"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{UserzUrl: srv.URL}, ctx))

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", "arbitrary.raw.token.string"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "stateless-ds")
		require.Contains(t, out, "valid")
	})

	t.Run("Raw sign-request generates valid signature envelope", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		cmd := cmdraw.New(ctx)
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"sign-request",
			"--key", privKeyB64,
			"--token", "sample-access-token",
			"--method", "POST",
			"--path", "/api/ingest/upload",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		sig := strings.TrimSpace(outBuf.String())
		require.NotEmpty(t, sig)
		// Composite signature header has <envelope>.<token> format
		require.Contains(t, sig, ".")
		require.Contains(t, sig, "sample-access-token")
	})

	t.Run("Raw sign-request fails when required flags are missing", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		cmd := cmdraw.New(ctx)
		cmd.SetArgs([]string{
			"sign-request",
			"--key", privKeyB64,
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Equal(t, exitcode.Usage, exitcode.Code(err))
	})

	t.Run("Raw check inspects dataset-refresh private key JSON and verifies server assertion", func(t *testing.T) {
		pub, priv, err := ed25519.GenerateKey(nil)
		require.NoError(t, err)
		seedB64 := base64.RawURLEncoding.EncodeToString(priv.Seed())
		jtiB64 := base64.RawURLEncoding.EncodeToString(pub)

		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/userz/refresh-dataset" {
				require.NotEmpty(t, r.Header.Get("X-I6-Signature"))
				w.Header().Set("Content-Type", "application/json")
				resp := &userapidatasettokenrefresh.RespPayload{
					AccessToken: "refreshed.dataset.token",
					Grants:      14,
				}
				_ = json.NewEncoder(w).Encode(resp)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "rf-json-prof"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{UserzUrl: srv.URL}, ctx))

		keyJSON := fmt.Sprintf(`{"dataset":"robot-dataset","priv_key":"%s","jti":"%s","grants":14}`, seedB64, jtiB64)

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", keyJSON})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset_refresh_key")
		require.Contains(t, out, "Ed25519 Private Key (Seed)")
		require.Contains(t, out, "Can Mint Both (Bounded & Unbounded)")
		require.Contains(t, out, "robot-dataset")
		require.Contains(t, out, jtiB64)
		require.Contains(t, out, "valid")
	})

	t.Run("Raw check inspects dataset-refresh public key JSON as public_key_only", func(t *testing.T) {
		pub, _, err := ed25519.GenerateKey(nil)
		require.NoError(t, err)
		jtiB64 := base64.RawURLEncoding.EncodeToString(pub)

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "pubkey-prof"

		pubJSON := fmt.Sprintf(`{"dataset":"public-ds","jti":"%s"}`, jtiB64)

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", pubJSON})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset_refresh_key")
		require.Contains(t, out, "Ed25519 Public Key (JTI)")
		require.Contains(t, out, "Public Key Only (Binding Target / Verification)")
		require.Contains(t, out, "public_key_only")
		require.Contains(t, out, "public-ds")
		require.Contains(t, out, jtiB64)
	})

	t.Run("Raw check inspects dataset-refresh from CLI block text", func(t *testing.T) {
		pub, priv, err := ed25519.GenerateKey(nil)
		require.NoError(t, err)
		seedB64 := base64.RawURLEncoding.EncodeToString(priv.Seed())
		jtiB64 := base64.RawURLEncoding.EncodeToString(pub)

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "cli-block-prof"

		cliBlock := fmt.Sprintf("Dataset Refresh Token Created:\n  JTI: %s\n  Dataset: cli-ds\n  Private Key: %s\n  Annotation: test worker", jtiB64, seedB64)

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", cliBlock})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset_refresh_key")
		require.Contains(t, out, "Ed25519 Private Key (Seed)")
		require.Contains(t, out, "Can Mint Both (Bounded & Unbounded)")
		require.Contains(t, out, "cli-ds")
		require.Contains(t, out, jtiB64)
	})

	t.Run("Raw check inspects raw 64-byte keypair", func(t *testing.T) {
		pub, priv, err := ed25519.GenerateKey(nil)
		require.NoError(t, err)
		keypairB64 := base64.RawURLEncoding.EncodeToString(priv)
		jtiB64 := base64.RawURLEncoding.EncodeToString(pub)

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "raw-64-prof"

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", keypairB64})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset_refresh_key")
		require.Contains(t, out, "Ed25519 Private Key (64-byte Keypair)")
		require.Contains(t, out, "Can Mint Both (Bounded & Unbounded)")
		require.Contains(t, out, jtiB64)
	})

	t.Run("Raw check inspects bounded dataset access token and displays bound client key", func(t *testing.T) {
		clientPubHex := "11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff"
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/userz/token/check" {
				w.Header().Set("Content-Type", "application/json")
				resp := &userapitokencheck.RespPayload{
					Valid:     true,
					TokenKind: "dataset_access_token",
					Summary:   "Valid sender-constrained token",
					Diagnostics: userapitokencheck.Diagnostics{
						Dataset:              "bound-ds",
						Mode:                 "sender_constrained",
						ClientPubKeyHex:      clientPubHex,
						TimeRemainingSeconds: 300,
					},
				}
				_ = json.NewEncoder(w).Encode(resp)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "bound-tok-prof"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{UserzUrl: srv.URL}, ctx))

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", "bound.access.token"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset_access_token")
		require.Contains(t, out, "Bounded (Sender-Constrained / PoP)")
		require.Contains(t, out, clientPubHex)
		require.Contains(t, out, "bound-ds")
		require.Contains(t, out, "valid")
	})

	t.Run("Raw check inspects unbounded dataset access token in json format", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/userz/token/check" {
				w.Header().Set("Content-Type", "application/json")
				resp := &userapitokencheck.RespPayload{
					Valid:     true,
					TokenKind: "dataset_access_token",
					Summary:   "Valid bearer token",
					Diagnostics: userapitokencheck.Diagnostics{
						Dataset:              "unbound-ds",
						Mode:                 "unbound_bearer",
						TimeRemainingSeconds: 600,
					},
				}
				_ = json.NewEncoder(w).Encode(resp)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "unbound-tok-prof"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{UserzUrl: srv.URL}, ctx))

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "json", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--format", "json", "check", "unbound.access.token"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		var res map[string]any
		err = json.Unmarshal(outBuf.Bytes(), &res)
		require.NoError(t, err)
		require.Equal(t, true, res["valid"])
		require.Equal(t, "dataset_access_token", res["token_kind"])
		require.Equal(t, "Unbounded (Bearer)", res["mode"])
		require.Equal(t, "unbound-ds", res["target"])
		require.Equal(t, "valid", res["status"])
	})

	t.Run("Raw check routes composite request signature into ReqPayload.Signature", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/userz/token/check" {
				var req userapitokencheck.ReqPayload
				_ = json.NewDecoder(r.Body).Decode(&req)
				require.Equal(t, "env_89B.access_token", req.Signature)
				require.Empty(t, req.Token)
				w.Header().Set("Content-Type", "application/json")
				resp := &userapitokencheck.RespPayload{
					Valid:     true,
					TokenKind: "request_signature",
					Summary:   "Valid request signature",
					Diagnostics: userapitokencheck.Diagnostics{
						ClientPubKeyHex: "aabbcc",
					},
				}
				_ = json.NewEncoder(w).Encode(resp)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "sig-prof"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{UserzUrl: srv.URL}, ctx))

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", "env_89B.access_token"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "request_signature")
		require.Contains(t, out, "Bounded (Sender-Constrained / PoP)")
		require.Contains(t, out, "valid")
	})

	t.Run("Raw check resolves dataset from I6_CLI_DATASET environment variable", func(t *testing.T) {
		pub, priv, err := ed25519.GenerateKey(nil)
		require.NoError(t, err)
		keypairB64 := base64.RawURLEncoding.EncodeToString(priv)
		jtiB64 := base64.RawURLEncoding.EncodeToString(pub)

		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/userz/refresh-dataset" {
				require.NotEmpty(t, r.Header.Get("X-I6-Signature"))
				w.Header().Set("Content-Type", "application/json")
				resp := &userapidatasettokenrefresh.RespPayload{
					AccessToken: "refreshed.env.token",
					Grants:      14,
				}
				_ = json.NewEncoder(w).Encode(resp)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "env-ds-prof"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{UserzUrl: srv.URL}, ctx))

		rev, err := cliconfig.PropDataset.Set(ctx, "%s", "env-resolved-ds")
		require.NoError(t, err)
		defer rev.Close()

		cmd := cmdraw.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "table", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "check", keypairB64})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset_refresh_key")
		require.Contains(t, out, "env-resolved-ds")
		require.Contains(t, out, jtiB64)
		require.Contains(t, out, "valid")
	})
}
