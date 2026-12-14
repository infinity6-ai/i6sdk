package tokens_test

import (
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensManagerUserTokens(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		userToken *tokens.UserToken
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		mgr := tokens.NewManager(tokens.Options{
			Store: tokens.NewMemoryStore(),
		})

		err := mgr.SetUserToken(ctx, s.userToken)
		require.NoError(t, err)

		got, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.NotNil(t, got)
		require.Equal(t, s.userToken.UserId, got.UserId)
		require.Equal(t, s.userToken.UserAccessToken, got.UserAccessToken)

		activeTok, err := mgr.GetValidAccessToken(ctx)
		require.NoError(t, err)
		require.Equal(t, s.userToken.UserAccessToken, activeTok)

		providerTok, err := mgr.Token(ctx)
		require.NoError(t, err)
		require.Equal(t, s.userToken.UserAccessToken, providerTok)

		err = mgr.RemoveUserToken(ctx)
		require.NoError(t, err)

		deleted, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, deleted)
	}

	t.Run("Stores and retrieves valid user token", func(t *testing.T) {
		check(t, testScenario{
			userToken: &tokens.UserToken{
				UserId:          "usr-alice",
				UserAccessToken: "token-alice-123",
				ExpiresAt:       time.Now().Add(1 * time.Hour).UnixMilli(),
			},
		})
	})
}

func TestUnitTokensManagerMutualExclusivity(t *testing.T) {
	ctx := t.Context()

	mgr := tokens.NewManager(tokens.Options{
		Store: tokens.NewMemoryStore(),
	})

	t.Run("Setting user token clears robot refresh tokens", func(t *testing.T) {
		err := mgr.SetDatasetRefreshToken(ctx, "orders", "robot-key-orders")
		require.NoError(t, err)

		k, err := mgr.GetDatasetRefreshToken(ctx, "orders")
		require.NoError(t, err)
		require.Equal(t, "robot-key-orders", k)

		err = mgr.SetUserToken(ctx, &tokens.UserToken{
			UserId:          "usr-bob",
			UserAccessToken: "token-bob",
		})
		require.NoError(t, err)

		kAfter, err := mgr.GetDatasetRefreshToken(ctx, "orders")
		require.NoError(t, err)
		require.Empty(t, kAfter)
	})

	t.Run("Setting robot refresh token clears human user token", func(t *testing.T) {
		err := mgr.SetUserToken(ctx, &tokens.UserToken{
			UserId:          "usr-bob",
			UserAccessToken: "token-bob",
		})
		require.NoError(t, err)

		err = mgr.SetDatasetRefreshToken(ctx, "analytics", "robot-key-analytics")
		require.NoError(t, err)

		ut, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, ut)
	})
}

func TestUnitTokensManagerExpirationCheck(t *testing.T) {
	mgr := tokens.NewManager(tokens.Options{})

	type testScenario struct {
		token       *tokens.UserToken
		skewSeconds float64
		wantExpired bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := mgr.IsAccessTokenExpiredWithSkew(s.token, s.skewSeconds)
		require.Equal(t, s.wantExpired, got)
	}

	t.Run("Token expiring in future is not expired", func(t *testing.T) {
		check(t, testScenario{
			token: &tokens.UserToken{
				UserAccessToken: "valid",
				ExpiresAt:       time.Now().Add(10 * time.Minute).UnixMilli(),
			},
			skewSeconds: 30,
			wantExpired: false,
		})
	})

	t.Run("Token expiring within skew is considered expired", func(t *testing.T) {
		check(t, testScenario{
			token: &tokens.UserToken{
				UserAccessToken: "expiring-soon",
				ExpiresAt:       time.Now().Add(10 * time.Second).UnixMilli(),
			},
			skewSeconds: 30,
			wantExpired: true,
		})
	})

	t.Run("Nil token is considered expired", func(t *testing.T) {
		check(t, testScenario{
			token:       nil,
			skewSeconds: 30,
			wantExpired: true,
		})
	})
}

func TestUnitTokensManagerClearTokens(t *testing.T) {
	ctx := t.Context()
	mgr := tokens.NewManager(tokens.Options{
		Store: tokens.NewMemoryStore(),
	})

	err := mgr.SetUserToken(ctx, &tokens.UserToken{
		UserId:          "user-1",
		UserAccessToken: "tok-1",
	})
	require.NoError(t, err)

	err = mgr.ClearTokens(ctx)
	require.NoError(t, err)

	ut, err := mgr.GetUserToken(ctx)
	require.NoError(t, err)
	require.Nil(t, ut)
}
