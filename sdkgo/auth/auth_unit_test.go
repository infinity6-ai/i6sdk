package auth_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/auth"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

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
