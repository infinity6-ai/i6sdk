package tokens_test

import (
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensDatasetLifecycle(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		dataset string
		token   *tokens.DatasetToken
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		mgr := tokens.NewManager(tokens.Options{
			Store: tokens.NewMemoryStore(),
		})

		err := mgr.SetDatasetToken(ctx, s.token)
		require.NoError(t, err)

		got, err := mgr.GetDatasetToken(ctx, s.dataset)
		require.NoError(t, err)
		require.NotNil(t, got)
		require.Equal(t, s.token.Dataset, got.Dataset)
		require.Equal(t, s.token.AccessToken, got.AccessToken)

		err = mgr.DeleteDatasetToken(ctx, s.dataset)
		require.NoError(t, err)

		deleted, err := mgr.GetDatasetToken(ctx, s.dataset)
		require.NoError(t, err)
		require.Nil(t, deleted)
	}

	t.Run("Stores, retrieves, and deletes dataset token", func(t *testing.T) {
		check(t, testScenario{
			dataset: "analytics_ds",
			token: &tokens.DatasetToken{
				Dataset:     "analytics_ds",
				AccessToken: "token_abc_123",
				ExpiresAt:   time.Now().Add(1 * time.Hour).UnixMilli(),
				Grants:      grants.Read,
			},
		})
	})
}

func TestUnitTokensDatasetRefreshKeyStorage(t *testing.T) {
	ctx := t.Context()

	mgr := tokens.NewManager(tokens.Options{
		Store: tokens.NewMemoryStore(),
	})

	err := mgr.SetDatasetRefreshToken(ctx, "ds1", "robot_key_1")
	require.NoError(t, err)
	err = mgr.SetDatasetRefreshToken(ctx, "ds2", "robot_key_2")
	require.NoError(t, err)

	t.Run("Retrieves refresh key by dataset", func(t *testing.T) {
		k1, err := mgr.GetDatasetRefreshToken(ctx, "ds1")
		require.NoError(t, err)
		require.Equal(t, "robot_key_1", k1)
	})

	t.Run("Lists all dataset refresh keys", func(t *testing.T) {
		all, err := mgr.GetDatasetRefreshTokensMap(ctx)
		require.NoError(t, err)
		require.Len(t, all, 2)
		require.Equal(t, "robot_key_1", all["ds1"])
		require.Equal(t, "robot_key_2", all["ds2"])
	})
}
