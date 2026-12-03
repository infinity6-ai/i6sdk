package auth_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/auth"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitPKCE(t *testing.T) {
	t.Run("GenerateCodeVerifier respects bounds and returns valid url-safe string", func(t *testing.T) {
		v, err := auth.GenerateCodeVerifier(64)
		require.NoError(t, err)
		require.Equal(t, 64, len(v))
		require.False(t, strings.ContainsAny(v, "+/="))
	})

	t.Run("GenerateCodeVerifier clamps length between 43 and 128", func(t *testing.T) {
		shortV, err := auth.GenerateCodeVerifier(10)
		require.NoError(t, err)
		require.Equal(t, 43, len(shortV))

		longV, err := auth.GenerateCodeVerifier(200)
		require.NoError(t, err)
		require.Equal(t, 128, len(longV))
	})

	t.Run("GenerateCodeChallenge creates valid unpadded sha256 challenge", func(t *testing.T) {
		v, err := auth.GenerateCodeVerifier(64)
		require.NoError(t, err)

		challenge := auth.GenerateCodeChallenge(v)
		require.NotEmpty(t, challenge)
		require.False(t, strings.Contains(challenge, "="))
		require.False(t, strings.Contains(challenge, "+"))
		require.False(t, strings.Contains(challenge, "/"))
	})
}

func TestUnitAuthClient(t *testing.T) {
	ctx := t.Context()

	mgr := tokens.New(tokens.ManagerOptions{})
	client := auth.New(auth.Options{
		Tokens: mgr,
		Apis:   sdkspecz.NewApis(nil),
		App:    "test-app",
	})

	t.Run("Me returns nil when not logged in", func(t *testing.T) {
		user, err := client.Me(ctx)
		require.NoError(t, err)
		require.Nil(t, user)
	})

	t.Run("Tokens getter returns token manager", func(t *testing.T) {
		require.NotNil(t, client.Tokens())
	})

	t.Run("SignOut cleans stored token gracefully", func(t *testing.T) {
		err := client.SignOut(ctx)
		require.NoError(t, err)
	})
}
