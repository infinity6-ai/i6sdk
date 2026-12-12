package tokens_test

import (
	"context"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitUserTokenCRUD(t *testing.T) {
	ctx := t.Context()
	store := tokenstore.NewMemory()
	mgr := tokens.New(tokens.ManagerOptions{Store: store})

	t.Run("Get missing user token returns nil without error", func(t *testing.T) {
		tok, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, tok)
	})

	t.Run("Set and Get stores and retrieves user token", func(t *testing.T) {
		rfExp := time.Now().Add(30 * 24 * time.Hour).UnixMilli()
		input := &tokens.UserToken{
			UserAccessToken:       "access-token-123",
			UserRefreshToken:      "refresh-token-456",
			UserId:                "usr_abc",
			ExpiresAt:             time.Now().Add(1 * time.Hour).UnixMilli(),
			RefreshTokenExpiresAt: &rfExp,
		}

		err := mgr.SetUserToken(ctx, input)
		require.NoError(t, err)

		got, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.NotNil(t, got)
		require.Equal(t, input.UserAccessToken, got.UserAccessToken)
		require.Equal(t, input.UserRefreshToken, got.UserRefreshToken)
		require.Equal(t, input.UserId, got.UserId)
		require.Equal(t, input.ExpiresAt, got.ExpiresAt)
		require.Equal(t, *input.RefreshTokenExpiresAt, *got.RefreshTokenExpiresAt)
	})

	t.Run("RemoveUserToken deletes user token", func(t *testing.T) {
		err := mgr.RemoveUserToken(ctx)
		require.NoError(t, err)

		got, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, got)
	})
}

func TestUnitSilentUserTokenRenewal(t *testing.T) {
	ctx := t.Context()

	t.Run("Returns valid cached access token without API call", func(t *testing.T) {
		store := tokenstore.NewMemory()
		var apiCalls int32
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, _ apiz.Api) (int, error) {
				atomic.AddInt32(&apiCalls, 1)
				return 200, nil
			},
		}

		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})
		_ = mgr.SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken:  "valid-jwt",
			UserRefreshToken: "ref-xyz",
			ExpiresAt:        time.Now().Add(1 * time.Hour).UnixMilli(),
		})

		token, err := mgr.GetValidAccessToken(ctx)
		require.NoError(t, err)
		require.Equal(t, "valid-jwt", token)
		require.Equal(t, int32(0), atomic.LoadInt32(&apiCalls))
	})

	t.Run("Silently refreshes expired access token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		var refreshCalls int32
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if rApi, ok := api.(*userapiauthrefresh.Api); ok {
					atomic.AddInt32(&refreshCalls, 1)
					require.Equal(t, "ref-old", rApi.Req.Payload.RefreshToken)
					rApi.Resp = &userapiauthrefresh.Resp{
						Payload: &userapiauthrefresh.RespPayload{
							UserAccessToken:  "fresh-jwt-token",
							UserRefreshToken: "ref-new",
							UserId:           "usr_123",
							ExpiresAt:        time.Now().Add(1 * time.Hour).UnixMilli(),
						},
					}
					return 200, nil
				}
				return 404, fmt.Errorf("unexpected api: %s", api.ApiSpec().Id)
			},
		}

		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})
		_ = mgr.SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken:  "expired-jwt",
			UserRefreshToken: "ref-old",
			ExpiresAt:        time.Now().Add(-10 * time.Minute).UnixMilli(),
		})

		freshToken, err := mgr.GetValidAccessToken(ctx)
		require.NoError(t, err)
		require.Equal(t, "fresh-jwt-token", freshToken)
		require.Equal(t, int32(1), atomic.LoadInt32(&refreshCalls))

		// Check updated token in store
		saved, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Equal(t, "fresh-jwt-token", saved.UserAccessToken)
		require.Equal(t, "ref-new", saved.UserRefreshToken)
	})

	t.Run("Double-checked locking deduplicates concurrent refreshes", func(t *testing.T) {
		store := tokenstore.NewMemory()
		var refreshCalls int32
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, api apiz.Api) (int, error) {
				if rApi, ok := api.(*userapiauthrefresh.Api); ok {
					atomic.AddInt32(&refreshCalls, 1)
					time.Sleep(20 * time.Millisecond) // simulate network latency
					rApi.Resp = &userapiauthrefresh.Resp{
						Payload: &userapiauthrefresh.RespPayload{
							UserAccessToken:  "fresh-concurrent-jwt",
							UserRefreshToken: "ref-new",
							ExpiresAt:        time.Now().Add(1 * time.Hour).UnixMilli(),
						},
					}
					return 200, nil
				}
				return 404, nil
			},
		}

		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})
		_ = mgr.SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken:  "expired-jwt",
			UserRefreshToken: "ref-old",
			ExpiresAt:        time.Now().Add(-10 * time.Minute).UnixMilli(),
		})

		var wg sync.WaitGroup
		concurrency := 8
		tokensOut := make([]string, concurrency)
		for i := 0; i < concurrency; i++ {
			wg.Add(1)
			go func(idx int) {
				defer wg.Done()
				tok, err := mgr.GetValidAccessToken(context.Background())
				if err == nil {
					tokensOut[idx] = tok
				}
			}(i)
		}
		wg.Wait()

		// Refresh should have happened exactly ONCE
		require.Equal(t, int32(1), atomic.LoadInt32(&refreshCalls))
		for _, tok := range tokensOut {
			require.Equal(t, "fresh-concurrent-jwt", tok)
		}
	})

	t.Run("401 error clears user token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		apis := &sdkspecz.SdkApis{
			Invoker: func(_ context.Context, _ apiz.Api) (int, error) {
				return 401, fmt.Errorf("invalid refresh token")
			},
		}

		mgr := tokens.New(tokens.ManagerOptions{Store: store, Apis: apis})
		_ = mgr.SetUserToken(ctx, &tokens.UserToken{
			UserAccessToken:  "expired-jwt",
			UserRefreshToken: "revoked-ref",
			ExpiresAt:        time.Now().Add(-10 * time.Minute).UnixMilli(),
		})

		_, err := mgr.GetValidAccessToken(ctx)
		require.Error(t, err)

		// Store should be cleared
		saved, err := mgr.GetUserToken(ctx)
		require.NoError(t, err)
		require.Nil(t, saved)
	})
}
