package tokens_test

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"sync/atomic"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccesscreate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefresh"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitDatasetTokenCRUD(t *testing.T) {
	ctx := t.Context()
	store := tokenstore.NewMemory()
	mgr := tokens.New(tokens.ManagerOptions{Store: store})

	t.Run("Get missing dataset token returns nil", func(t *testing.T) {
		tok, err := mgr.GetDatasetToken(ctx, "ds1")
		require.NoError(t, err)
		require.Nil(t, tok)
	})

	t.Run("Set and Get stores and retrieves dataset tokens", func(t *testing.T) {
		dt := &tokens.DatasetToken{
			Dataset:     "ds1",
			AccessToken: "ds-access-token-xyz",
			ExpiresAt:   time.Now().Add(5 * time.Minute).UnixMilli(),
			Grants:      grants.Read | grants.Write,
			Solution:    "relevance",
		}

		err := mgr.SetDatasetToken(ctx, "ds1", dt)
		require.NoError(t, err)

		got, err := mgr.GetDatasetToken(ctx, "ds1")
		require.NoError(t, err)
		require.NotNil(t, got)
		require.Equal(t, dt.Dataset, got.Dataset)
		require.Equal(t, dt.AccessToken, got.AccessToken)
		require.Equal(t, dt.Grants, got.Grants)

		// Check Map
		m, err := mgr.GetDatasetTokensMap(ctx)
		require.NoError(t, err)
		require.Len(t, m, 1)
		require.Equal(t, dt.AccessToken, m["ds1"].AccessToken)
	})

	t.Run("RemoveDatasetToken deletes specific token", func(t *testing.T) {
		err := mgr.RemoveDatasetToken(ctx, "ds1")
		require.NoError(t, err)

		got, err := mgr.GetDatasetToken(ctx, "ds1")
		require.NoError(t, err)
		require.Nil(t, got)
	})
}

func TestUnitDatasetRefreshTokenCRUD(t *testing.T) {
	ctx := t.Context()
	store := tokenstore.NewMemory()
	mgr := tokens.New(tokens.ManagerOptions{Store: store})

	t.Run("Set and Get robot Ed25519 keys", func(t *testing.T) {
		err := mgr.SetDatasetRefreshToken(ctx, "ds_robot", "ed25519_priv_key_base64")
		require.NoError(t, err)

		key, err := mgr.GetDatasetRefreshToken(ctx, "ds_robot")
		require.NoError(t, err)
		require.Equal(t, "ed25519_priv_key_base64", key)

		// Remove
		err = mgr.RemoveDatasetRefreshToken(ctx, "ds_robot")
		require.NoError(t, err)

		key, err = mgr.GetDatasetRefreshToken(ctx, "ds_robot")
		require.NoError(t, err)
		require.Empty(t, key)
	})
}

func TestUnitDatasetTokenDerivation(t *testing.T) {
	ctx := t.Context()

	t.Run("Derives dataset token using user access token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		var derivationCalls int32
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if dApi, ok := api.(*userapidatasettokenaccesscreate.Api); ok {
					atomic.AddInt32(&derivationCalls, 1)
					require.Equal(t, lakedsz.MustParse("my-dataset"), dApi.Req.Params.Dataset)
					require.Equal(t, "Bearer valid-user-token", dApi.Req.Headers.Authorization)
					dApi.Resp = &userapidatasettokenaccesscreate.Resp{
						Payload: &userapidatasettokenaccesscreate.RespPayload{
							AccessToken: "derived-ds-token-789",
							Dataset:     lakedsz.MustParse("my-dataset"),
							Grants:      grants.All(),
							ExpiresAt:   time.Now().Add(10 * time.Minute).UnixMilli(),
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})
		_ = mgr.SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken: "valid-user-token",
			ExpiresAt:       time.Now().Add(1 * time.Hour).UnixMilli(),
		})

		token, err := mgr.GetValidDatasetAccessToken(ctx, "my-dataset")
		require.NoError(t, err)
		require.Equal(t, "derived-ds-token-789", token)
		require.Equal(t, int32(1), atomic.LoadInt32(&derivationCalls))

		// Subsequent call is served from cache
		cachedToken, err := mgr.GetValidDatasetAccessToken(ctx, "my-dataset")
		require.NoError(t, err)
		require.Equal(t, "derived-ds-token-789", cachedToken)
		require.Equal(t, int32(1), atomic.LoadInt32(&derivationCalls))
	})

	t.Run("Derives dataset token using machine robot Ed25519 refresh key", func(t *testing.T) {
		store := tokenstore.NewMemory()
		_, privKey, err := ed25519.GenerateKey(rand.Reader)
		require.NoError(t, err)

		privKeyB64 := base64.RawURLEncoding.EncodeToString(privKey)

		var robotCalls int32
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if rApi, ok := api.(*userapidatasettokenrefresh.Api); ok {
					atomic.AddInt32(&robotCalls, 1)
					require.Equal(t, lakedsz.MustParse("robot-dataset"), rApi.Req.Payload.Dataset)
					require.NotEmpty(t, rApi.Req.Headers.SignatureHeader)
					require.Len(t, rApi.Req.Headers.SignatureHeader, 162) // 162 chars for 121B assertion

					rApi.Resp = &userapidatasettokenrefresh.Resp{
						Payload: &userapidatasettokenrefresh.RespPayload{
							AccessToken: "robot-ds-token-abc",
							Dataset:     lakedsz.MustParse("robot-dataset"),
							Grants:      grants.Write | grants.Read,
							ExpiresAt:   time.Now().Add(5 * time.Minute).UnixMilli(),
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})
		err = mgr.SetDatasetRefreshToken(ctx, "robot-dataset", privKeyB64)
		require.NoError(t, err)

		tok, err := mgr.GetValidDatasetAccessToken(ctx, "robot-dataset")
		require.NoError(t, err)
		require.Equal(t, "robot-ds-token-abc", tok)
		require.Equal(t, int32(1), atomic.LoadInt32(&robotCalls))
	})
}
