package tokens_test

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"net/url"
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkcorez/reqsign"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensSign(t *testing.T) {
	ctx := t.Context()

	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	require.NoError(t, err)

	privB64 := base64.RawURLEncoding.EncodeToString(priv)
	dataset := "orders"
	accessTok := "mock-access-token-xyz"

	setupMgr := func() *tokens.Manager {
		mgr := tokens.NewManager(tokens.Options{
			Store: tokens.NewMemoryStore(),
		})
		require.NoError(t, mgr.SetDatasetRefreshToken(ctx, dataset, privB64))
		require.NoError(t, mgr.SetDatasetToken(ctx, &tokens.DatasetToken{
			Dataset:     dataset,
			AccessToken: accessTok,
			ExpiresAt:   time.Now().Add(1 * time.Hour).UnixMilli(),
			Grants:      grants.Read | grants.Write,
		}))
		return mgr
	}

	t.Run("SignURL generates valid time-windowed pre-signed URL with i6sig", func(t *testing.T) {
		mgr := setupMgr()
		path := "/api/statecache/dataset/orders/statecache/skus/sqlite?store_id=42"

		signedURL, err := mgr.SignURL(ctx, "GET", path, nil)
		require.NoError(t, err)
		require.Contains(t, signedURL, "i6sig=")
		require.Contains(t, signedURL, "store_id=42")

		u, err := url.Parse(signedURL)
		require.NoError(t, err)

		sigStr := u.Query().Get("i6sig")
		require.NotEmpty(t, sigStr)

		tok, err := reqsign.Unpack(sigStr)
		require.NoError(t, err)
		require.True(t, tok.IsTimeWindowed(), "SignURL must use time-windowed mode with all zeros nonce")
		require.True(t, tok.UnsignedBody, "SignURL must default to unsigned body")
		require.Equal(t, accessTok, tok.AccessToken)

		// Verify signature against canonical string (with i6sig stripped)
		err = tok.Verify(pub, "GET", "/api/statecache/dataset/orders/statecache/skus/sqlite", "store_id=42", nil)
		require.NoError(t, err)
	})

	t.Run("SignRequest generates valid mutating signature with anti-replay nonce and body hash", func(t *testing.T) {
		mgr := setupMgr()
		path := "/api/statecache/dataset/orders/statecache/skus?store_id=42"
		payload := []byte(`{"puts":[{"id":"item-1","data":"active"}]}`)

		headers, err := mgr.SignRequest(ctx, "POST", path, nil, payload)
		require.NoError(t, err)
		require.NotNil(t, headers)

		sigHeader := headers["X-I6-Signature"]
		require.NotEmpty(t, sigHeader)

		tok, err := reqsign.Unpack(sigHeader)
		require.NoError(t, err)
		require.False(t, tok.IsTimeWindowed(), "SignRequest for POST must generate random anti-replay nonce")
		require.False(t, tok.UnsignedBody, "SignRequest must enforce body hash by default")
		require.Equal(t, accessTok, tok.AccessToken)

		err = tok.Verify(pub, "POST", "/api/statecache/dataset/orders/statecache/skus", "store_id=42", payload)
		require.NoError(t, err)
	})

	t.Run("SignURL fails if dataset cannot be inferred and not supplied in options", func(t *testing.T) {
		mgr := setupMgr()
		_, err := mgr.SignURL(ctx, "GET", "/api/custom/non-dataset/path", nil)
		require.Error(t, err)
		require.Contains(t, err.Error(), "dataset identifier could not be inferred")
	})

	t.Run("SignURL succeeds for arbitrary path when SignOptions.Dataset is explicitly provided", func(t *testing.T) {
		mgr := setupMgr()
		signedURL, err := mgr.SignURL(ctx, "GET", "/api/custom/download/file.bin", nil, tokens.SignOptions{
			Dataset: dataset,
		})
		require.NoError(t, err)
		require.Contains(t, signedURL, "i6sig=")
	})

	t.Run("Fails if refresh token private key is missing", func(t *testing.T) {
		mgr := tokens.NewManager(tokens.Options{
			Store: tokens.NewMemoryStore(),
		})
		require.NoError(t, mgr.SetDatasetToken(ctx, &tokens.DatasetToken{
			Dataset:     dataset,
			AccessToken: accessTok,
			ExpiresAt:   time.Now().Add(1 * time.Hour).UnixMilli(),
		}))

		_, err := mgr.SignURL(ctx, "GET", "/api/statecache/dataset/orders/statecache/skus/sqlite", nil)
		require.Error(t, err)
		require.Contains(t, err.Error(), "no refresh token (Ed25519 private key) found")
	})
}
