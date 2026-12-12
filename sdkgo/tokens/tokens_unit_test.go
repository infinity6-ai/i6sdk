package tokens_test

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitMutualExclusivity(t *testing.T) {
	ctx := t.Context()
	store := tokenstore.NewMemory()
	mgr := tokens.New(tokens.ManagerOptions{Store: store})

	t.Run("Setting user token clears robot key and derived tokens", func(t *testing.T) {
		err := mgr.SetDatasetRefreshToken(ctx, "ds1", "robot-key")
		require.NoError(t, err)
		err = mgr.SetDatasetToken(ctx, "ds1", &tokens.DatasetToken{Dataset: "ds1", AccessToken: "tok1"})
		require.NoError(t, err)

		// Set user token
		err = mgr.SetUserToken(ctx, &tokens.UserToken{UserAccessToken: "user-jwt"})
		require.NoError(t, err)

		// Robot key must be evicted
		rfKey, err := mgr.GetDatasetRefreshToken(ctx, "ds1")
		require.NoError(t, err)
		require.Empty(t, rfKey)

		// Derived token must be evicted
		dt, err := mgr.GetDatasetToken(ctx, "ds1")
		require.NoError(t, err)
		require.Nil(t, dt)

		// User token must exist
		ut, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.NotNil(t, ut)
		require.Equal(t, "user-jwt", ut.UserAccessToken)
	})

	t.Run("Setting robot key clears user token and derived tokens", func(t *testing.T) {
		err := mgr.SetUserToken(ctx, &tokens.UserToken{UserAccessToken: "user-jwt"})
		require.NoError(t, err)
		err = mgr.SetDatasetToken(ctx, "ds1", &tokens.DatasetToken{Dataset: "ds1", AccessToken: "tok1"})
		require.NoError(t, err)

		// Set robot key
		err = mgr.SetDatasetRefreshToken(ctx, "ds2", "robot-key-2")
		require.NoError(t, err)

		// User token must be evicted
		ut, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, ut)

		// Derived token must be evicted
		dt, err := mgr.GetDatasetToken(ctx, "ds1")
		require.NoError(t, err)
		require.Nil(t, dt)

		// Robot key must exist
		rfKey, err := mgr.GetDatasetRefreshToken(ctx, "ds2")
		require.NoError(t, err)
		require.Equal(t, "robot-key-2", rfKey)
	})
}

func TestUnitTokenExpiration(t *testing.T) {
	mgr := tokens.New(tokens.ManagerOptions{})

	t.Run("Nil token is expired", func(t *testing.T) {
		require.True(t, mgr.IsAccessTokenExpired(nil))
		require.True(t, mgr.IsRefreshTokenExpired(nil))
		require.True(t, mgr.IsDatasetTokenExpired(nil))
	})

	t.Run("Token with 0 expires_at does not expire", func(t *testing.T) {
		ut := &tokens.UserToken{UserAccessToken: "token", ExpiresAt: 0}
		require.False(t, mgr.IsAccessTokenExpired(ut))

		dt := &tokens.DatasetToken{AccessToken: "token", ExpiresAt: 0}
		require.False(t, mgr.IsDatasetTokenExpired(dt))
	})

	t.Run("Token expiring within skew is expired", func(t *testing.T) {
		// Expires in 10 seconds, but default skew is 30 seconds -> considered expired
		ut := &tokens.UserToken{
			UserAccessToken: "token",
			ExpiresAt:       time.Now().Add(10 * time.Second).UnixMilli(),
		}
		require.True(t, mgr.IsAccessTokenExpired(ut, 30.0))

		// If skew is 5 seconds, it's NOT expired yet
		require.False(t, mgr.IsAccessTokenExpired(ut, 5.0))
	})

	t.Run("Refresh token expired timestamp", func(t *testing.T) {
		past := time.Now().Add(-1 * time.Minute).UnixMilli()
		future := time.Now().Add(10 * time.Minute).UnixMilli()

		expired := &tokens.UserToken{
			UserRefreshToken:      "ref",
			RefreshTokenExpiresAt: &past,
		}
		require.True(t, mgr.IsRefreshTokenExpired(expired))

		valid := &tokens.UserToken{
			UserRefreshToken:      "ref",
			RefreshTokenExpiresAt: &future,
		}
		require.False(t, mgr.IsRefreshTokenExpired(valid))
	})
}

func TestUnitIngestToken(t *testing.T) {
	ctx := t.Context()

	t.Run("Ingests Ed25519 dataset refresh token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		_, privKey, err := ed25519.GenerateKey(rand.Reader)
		require.NoError(t, err)
		privKeyB64 := base64.RawURLEncoding.EncodeToString(privKey)

		res, err := mgr.IngestToken(ctx, privKeyB64, tokens.IngestOptions{Dataset: "my-dataset"})
		require.NoError(t, err)
		require.Equal(t, tokens.TokenTypeDatasetRefresh, res.Type)
		require.Equal(t, "my-dataset", res.Dataset)

		got, err := mgr.GetDatasetRefreshToken(ctx, "my-dataset")
		require.NoError(t, err)
		require.Equal(t, privKeyB64, got)
	})

	t.Run("Explicit Offline mode skips server check", func(t *testing.T) {
		store := tokenstore.NewMemory()
		serverCalled := false
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, _ apiz.Api) (int, error) {
				serverCalled = true
				return 500, fmt.Errorf("should not be called in offline mode")
			},
		}
		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})

		header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"none"}`))
		payload := base64.RawURLEncoding.EncodeToString([]byte(`{"dataset":"offline-ds","exp":1895000000}`))
		jwt := fmt.Sprintf("%s.%s.sig", header, payload)

		res, err := mgr.IngestToken(ctx, jwt, tokens.IngestOptions{Offline: true})
		require.NoError(t, err)
		require.False(t, serverCalled, "server should not be contacted in offline mode")
		require.Equal(t, tokens.TokenTypeDatasetBearer, res.Type)
		require.Equal(t, "offline-ds", res.Dataset)
	})

	t.Run("Ingests offline dataset bearer JWT token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"none"}`))
		payload := base64.RawURLEncoding.EncodeToString([]byte(`{"dataset":"fashion-ds","exp":1895000000}`))
		jwt := fmt.Sprintf("%s.%s.sig", header, payload)

		res, err := mgr.IngestToken(ctx, jwt)
		require.NoError(t, err)
		require.Equal(t, tokens.TokenTypeDatasetBearer, res.Type)
		require.Equal(t, "fashion-ds", res.Dataset)

		dt, err := mgr.GetDatasetToken(ctx, "fashion-ds")
		require.NoError(t, err)
		require.NotNil(t, dt)
		require.Equal(t, "fashion-ds", dt.Dataset)
	})

	t.Run("Ingests offline user access JWT token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"none"}`))
		payload := base64.RawURLEncoding.EncodeToString([]byte(`{"sub":"usr_999","exp":1895000000}`))
		jwt := fmt.Sprintf("%s.%s.sig", header, payload)

		res, err := mgr.IngestToken(ctx, jwt)
		require.NoError(t, err)
		require.Equal(t, tokens.TokenTypeUserAccess, res.Type)
		require.Equal(t, "usr_999", res.UserId)

		ut, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.NotNil(t, ut)
		require.Equal(t, "usr_999", ut.UserId)
	})
}
