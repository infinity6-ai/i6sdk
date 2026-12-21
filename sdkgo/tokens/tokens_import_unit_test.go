package tokens_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensImportOffline(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		token       string
		dataset     string
		wantType    tokens.TokenType
		wantUser    string
		wantDataset string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		mgr := tokens.NewManager(tokens.Options{Store: tokens.NewMemoryStore()})
		require.NoError(t, mgr.SetUserToken(ctx, &tokens.UserToken{UserAccessToken: "user-session"}))

		info, err := mgr.ImportToken(ctx, s.token, tokens.ImportOptions{Offline: true, Dataset: s.dataset})
		require.NoError(t, err)
		require.Equal(t, s.wantType, info.Type)
		require.Equal(t, s.dataset, info.Dataset)

		user, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Equal(t, s.wantUser, user.UserAccessToken)

		if s.dataset != "" {
			ds, err := mgr.GetDatasetToken(ctx, s.dataset)
			require.NoError(t, err)
			require.NotNil(t, ds)
			require.Equal(t, s.wantDataset, ds.AccessToken)
			require.Equal(t, s.dataset, ds.Dataset)
		}
	}

	t.Run("Token with dataset is stored as that dataset's bearer and keeps the user session", func(t *testing.T) {
		check(t, testScenario{
			token:       "dataset-bearer",
			dataset:     "ds1",
			wantType:    tokens.TokenTypeDatasetBearer,
			wantUser:    "user-session",
			wantDataset: "dataset-bearer",
		})
	})

	t.Run("Token without dataset is stored as the user access token", func(t *testing.T) {
		check(t, testScenario{
			token:    "user-access",
			wantType: tokens.TokenTypeUserAccess,
			wantUser: "user-access",
		})
	})
}
