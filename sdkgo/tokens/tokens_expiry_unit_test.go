package tokens_test

import (
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/stretchr/testify/require"
)

// testJWT builds an unsigned JWT with the given claims (the SDK only reads them).
func testJWT(t *testing.T, claims map[string]any) string {
	t.Helper()
	enc := func(v any) string {
		b, err := json.Marshal(v)
		require.NoError(t, err)
		return base64.RawURLEncoding.EncodeToString(b)
	}
	return enc(map[string]any{"alg": "EdDSA", "typ": "JWT"}) + "." + enc(claims) + ".c2ln"
}

// testDatasetToken builds a dataset access token laid out like i6userz token/token_dataset.go:
// byte 0 type 1, bytes 1-4 exp (big-endian unix seconds), the rest padding up to the 106-byte minimum.
func testDatasetToken(exp time.Time) string {
	raw := make([]byte, 120)
	raw[0] = 1
	binary.BigEndian.PutUint32(raw[1:5], uint32(exp.Unix()))
	return base64.RawURLEncoding.EncodeToString(raw)
}

func TestUnitTokensExpiryFromToken(t *testing.T) {
	m := tokens.NewManager(tokens.Options{Store: tokens.NewMemoryStore()})
	past, future := time.Now().Add(-time.Hour), time.Now().Add(time.Hour)

	t.Run("JwtExpiresAtMs reads exp in seconds as milliseconds", func(t *testing.T) {
		require.Equal(t, future.Unix()*1000, tokens.JwtExpiresAtMs(testJWT(t, map[string]any{"exp": future.Unix()})))
		require.Zero(t, tokens.JwtExpiresAtMs(testJWT(t, map[string]any{"sub": "u"})), "no exp")
		require.Zero(t, tokens.JwtExpiresAtMs("opaque"), "not a JWT")
	})

	t.Run("DatasetTokenExpiresAtMs reads bytes 1-4", func(t *testing.T) {
		require.Equal(t, future.Unix()*1000, tokens.DatasetTokenExpiresAtMs(testDatasetToken(future)))
		require.Zero(t, tokens.DatasetTokenExpiresAtMs("opaque"), "not a dataset token")
		short := base64.RawURLEncoding.EncodeToString([]byte{1, 0, 0, 0, 1})
		require.Zero(t, tokens.DatasetTokenExpiresAtMs(short), "too short")
	})

	t.Run("user token without expires_at follows the JWT exp", func(t *testing.T) {
		require.True(t, m.IsAccessTokenExpired(&tokens.UserToken{UserAccessToken: testJWT(t, map[string]any{"exp": past.Unix()})}))
		require.False(t, m.IsAccessTokenExpired(&tokens.UserToken{UserAccessToken: testJWT(t, map[string]any{"exp": future.Unix()})}))
		require.False(t, m.IsAccessTokenExpired(&tokens.UserToken{UserAccessToken: testJWT(t, map[string]any{"sub": "u"})}), "JWT without exp never expires")
	})

	t.Run("expires_at wins over the token", func(t *testing.T) {
		tok := testJWT(t, map[string]any{"exp": future.Unix()})
		require.True(t, m.IsAccessTokenExpired(&tokens.UserToken{UserAccessToken: tok, ExpiresAt: past.UnixMilli()}))
	})

	t.Run("dataset token without expires_at follows the exp inside it", func(t *testing.T) {
		require.True(t, m.IsDatasetTokenExpired(&tokens.DatasetToken{AccessToken: testDatasetToken(past)}))
		require.False(t, m.IsDatasetTokenExpired(&tokens.DatasetToken{AccessToken: testDatasetToken(future)}))
		require.False(t, m.IsDatasetTokenExpired(&tokens.DatasetToken{AccessToken: "opaque"}), "unreadable: the server decides")
	})
}
