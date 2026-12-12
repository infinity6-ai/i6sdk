package auth_test

import (
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkgov2/auth"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitAuthClientTokensIntegration(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		userToken *tokens.UserToken
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		mgr := tokens.NewManager(tokens.Options{
			Store: tokens.NewMemoryStore(),
		})
		cli := auth.NewClient(auth.Options{
			Tokens: mgr,
			App:    "test-app",
		})
		require.NotNil(t, cli.Tokens())

		err := mgr.SetUserToken(ctx, s.userToken)
		require.NoError(t, err)

		tok, err := cli.GetValidAccessToken(ctx)
		require.NoError(t, err)
		require.Equal(t, s.userToken.UserAccessToken, tok)

		err = cli.SignOut(ctx)
		require.NoError(t, err)

		cleared, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, cleared)
	}

	t.Run("Auth client retrieves valid access token and signs out", func(t *testing.T) {
		check(t, testScenario{
			userToken: &tokens.UserToken{
				UserId:          "usr-test",
				UserAccessToken: "tok-test-access",
				ExpiresAt:       time.Now().Add(1 * time.Hour).UnixMilli(),
			},
		})
	})
}
