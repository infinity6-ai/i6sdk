package client_test

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefresh"
	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/infinity6-ai/i6sdk/sdkgo/config"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/stretchr/testify/require"
)

// A robot key mints its dataset token unbound: the client sends it as a plain bearer, and userz
// refuses a key-bound token used that way ("key-bound signature tokens cannot be used as bearer tokens").
func TestUnitClientRobotKeyMintsUnboundToken(t *testing.T) {
	ctx := t.Context()
	const dataset = "robot-ds"

	var payloads []map[string]any
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/userz/refresh-dataset" {
			http.NotFound(w, r)
			return
		}
		require.NotEmpty(t, r.Header.Get("X-I6-Signature"))
		var p map[string]any
		require.NoError(t, json.NewDecoder(r.Body).Decode(&p))
		payloads = append(payloads, p)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(&userapidatasettokenrefresh.RespPayload{AccessToken: "unbound.dataset.token", Grants: 14})
	}))
	defer srv.Close()

	cli, err := client.New(ctx,
		client.WithConfig(config.Config{Urls: config.Urls{Userz: srv.URL, Decsuite: srv.URL, Tfinfer: srv.URL}}),
		client.WithTokenStore(tokens.NewMemoryStore()),
	)
	require.NoError(t, err)

	_, priv, err := ed25519.GenerateKey(rand.Reader)
	require.NoError(t, err)
	require.NoError(t, cli.Tokens().SetDatasetRefreshToken(ctx, dataset, base64.RawURLEncoding.EncodeToString(priv)))

	tok, err := cli.Tokens().GetValidDatasetAccessToken(ctx, dataset)
	require.NoError(t, err)
	require.Equal(t, "unbound.dataset.token", tok)
	require.Len(t, payloads, 1)
	require.Equal(t, dataset, payloads[0]["dataset"])
	require.Equal(t, true, payloads[0]["unbound"])
	// exp_seconds 0 (or none): userz gives its default lifetime (1 hour). It used to send 300, so
	// the tokens expired after 5 minutes.
	if v, ok := payloads[0]["exp_seconds"]; ok {
		require.Equal(t, float64(0), v)
	}

	// A lifetime the caller asks for is sent.
	_, err = cli.Tokens().RefreshDatasetAccessToken(ctx, dataset, tokens.DatasetTokenOptions{ExpSeconds: 120})
	require.NoError(t, err)
	require.Len(t, payloads, 2)
	require.Equal(t, float64(120), payloads[1]["exp_seconds"])
}
