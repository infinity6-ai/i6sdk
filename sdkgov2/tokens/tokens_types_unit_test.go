package tokens_test

import (
	"encoding/json"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensTypesSerialization(t *testing.T) {
	type testScenario struct {
		name       string
		token      tokens.UserToken
		wantUserId string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		raw, err := json.Marshal(s.token)
		require.NoError(t, err)

		var unmarshaled tokens.UserToken
		err = json.Unmarshal(raw, &unmarshaled)
		require.NoError(t, err)
		require.Equal(t, s.wantUserId, unmarshaled.UserId)
		require.Equal(t, s.token.UserAccessToken, unmarshaled.UserAccessToken)
	}

	t.Run("Serializes and deserializes UserToken successfully", func(t *testing.T) {
		check(t, testScenario{
			name: "UserToken",
			token: tokens.UserToken{
				UserAccessToken: "access-123",
				UserId:          "usr-456",
				ExpiresAt:       1700000000000,
			},
			wantUserId: "usr-456",
		})
	})
}

func TestUnitTokensDatasetSerialization(t *testing.T) {
	type testScenario struct {
		datasetToken tokens.DatasetToken
		wantDs       string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		raw, err := json.Marshal(s.datasetToken)
		require.NoError(t, err)

		var unmarshaled tokens.DatasetToken
		err = json.Unmarshal(raw, &unmarshaled)
		require.NoError(t, err)
		require.Equal(t, s.wantDs, unmarshaled.Dataset)
	}

	t.Run("Serializes and deserializes DatasetToken successfully", func(t *testing.T) {
		check(t, testScenario{
			datasetToken: tokens.DatasetToken{
				Dataset:     "orders",
				AccessToken: "ds-tok-999",
				Grants:      grants.Read,
			},
			wantDs: "orders",
		})
	})
}
