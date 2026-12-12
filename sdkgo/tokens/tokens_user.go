package tokens

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
)

const (
	// UserTokenKey is the storage key for user authentication tokens.
	UserTokenKey = "i6_user_user_token"
)

// UserToken represents authenticated human user credentials.
type UserToken struct {
	UserAccessToken       string `json:"user_access_token"`
	UserRefreshToken      string `json:"user_refresh_token,omitempty"`
	UserId                string `json:"user_id,omitempty"`
	ExpiresAt             int64  `json:"expires_at,omitempty"`               // epoch milliseconds
	RefreshTokenExpiresAt *int64 `json:"refresh_token_expires_at,omitempty"` // epoch milliseconds
}

// GetUserToken retrieves the stored user token if present.
func (m *Manager) GetUserToken(ctx context.Context) (*UserToken, error) {
	val, err := m.store.Get(ctx, UserTokenKey)
	if err != nil {
		return nil, fmt.Errorf("failed to get user token from store: %w", err)
	}
	if strings.TrimSpace(val) == "" {
		return nil, nil
	}
	var token UserToken
	if err := json.Unmarshal([]byte(val), &token); err != nil {
		return nil, fmt.Errorf("failed to unmarshal user token: %w", err)
	}
	return &token, nil
}

// SetUserToken stores the given user token and evicts any robot keys and derived dataset access tokens.
func (m *Manager) SetUserToken(ctx context.Context, token *UserToken) error {
	if token == nil {
		return m.RemoveUserToken(ctx)
	}
	raw, err := json.Marshal(token)
	if err != nil {
		return fmt.Errorf("failed to marshal user token: %w", err)
	}
	// Mutual exclusivity: clear any machine robot refresh keys
	if err := m.store.DeletePrefix(ctx, DatasetRefreshPrefix); err != nil {
		return fmt.Errorf("failed to clear robot refresh tokens: %w", err)
	}
	// Clear any previous derived dataset tokens
	if err := m.store.DeletePrefix(ctx, DatasetTokenPrefix); err != nil {
		return fmt.Errorf("failed to clear derived dataset tokens: %w", err)
	}

	if err := m.store.Set(ctx, UserTokenKey, string(raw)); err != nil {
		return fmt.Errorf("failed to store user token: %w", err)
	}
	return nil
}

// RemoveUserToken deletes the stored user token.
func (m *Manager) RemoveUserToken(ctx context.Context) error {
	if err := m.store.Delete(ctx, UserTokenKey); err != nil {
		return fmt.Errorf("failed to delete user token from store: %w", err)
	}
	return nil
}

// IsAccessTokenExpired checks whether the user access token is expired or expiring within skewSeconds.
func (m *Manager) IsAccessTokenExpired(token *UserToken, skewSeconds ...float64) bool {
	if token == nil || token.UserAccessToken == "" {
		return true
	}
	if token.ExpiresAt == 0 {
		return false
	}
	skew := DefaultSkewSeconds
	if len(skewSeconds) > 0 {
		skew = skewSeconds[0]
	}
	nowMs := time.Now().UnixMilli()
	return nowMs >= (token.ExpiresAt - int64(skew*1000))
}

// IsRefreshTokenExpired checks whether the user refresh token is missing or expired.
func (m *Manager) IsRefreshTokenExpired(token *UserToken) bool {
	if token == nil || token.UserRefreshToken == "" {
		return true
	}
	if token.RefreshTokenExpiresAt != nil && *token.RefreshTokenExpiresAt > 0 {
		return time.Now().UnixMilli() >= *token.RefreshTokenExpiresAt
	}
	return false
}

// GetValidAccessToken returns an active user access token, silently refreshing it if expired.
// Employs double-checked locking to avoid concurrent refresh storms.
func (m *Manager) GetValidAccessToken(ctx context.Context, skewSeconds ...float64) (string, error) {
	// 1. Fast read without mutex
	ut, err := m.GetUserToken(ctx)
	if err != nil {
		return "", err
	}
	if ut != nil && !m.IsAccessTokenExpired(ut, skewSeconds...) {
		return ut.UserAccessToken, nil
	}

	// If no user token in store, fall back to initial static token
	if ut == nil {
		if m.initialToken != "" {
			return m.initialToken, nil
		}
		return "", nil
	}

	// 2. Slow path: synchronize under mutex
	m.refreshMu.Lock()
	defer m.refreshMu.Unlock()

	// Re-check under lock in case another goroutine refreshed it
	ut, err = m.GetUserToken(ctx)
	if err != nil {
		return "", err
	}
	if ut != nil && !m.IsAccessTokenExpired(ut, skewSeconds...) {
		return ut.UserAccessToken, nil
	}

	// Check if refresh token is present and valid
	if ut == nil || ut.UserRefreshToken == "" || m.IsRefreshTokenExpired(ut) {
		if m.initialToken != "" {
			return m.initialToken, nil
		}
		return "", nil
	}

	// 3. Perform silent renewal via SdkApis
	if m.apis == nil {
		if m.initialToken != "" {
			return m.initialToken, nil
		}
		return "", fmt.Errorf("cannot refresh user token: apis client not wired")
	}

	refreshApi := &userapiauthrefresh.Api{
		Req: &userapiauthrefresh.Req{
			Payload: &userapiauthrefresh.ReqPayload{
				RefreshToken: ut.UserRefreshToken,
			},
		},
	}

	status, err := m.apis.User().AuthRefresh(ctx, refreshApi)
	if err != nil || status < 200 || status >= 300 || refreshApi.Resp == nil || refreshApi.Resp.Payload == nil {
		if status == 401 || status == 403 {
			if removeErr := m.RemoveUserToken(ctx); removeErr != nil {
				return "", fmt.Errorf("token rejected with status %d and failed to remove invalid user token: %w", status, removeErr)
			}
		}
		if m.initialToken != "" {
			return m.initialToken, nil
		}
		return "", fmt.Errorf("failed to refresh user token (status %d): %w", status, err)
	}

	p := refreshApi.Resp.Payload
	expAt := p.ExpiresAt
	if 0 < expAt && expAt < 10_000_000_000 {
		expAt *= 1000
	}

	var rfExp *int64
	if p.RefreshTokenExpiresAt > 0 {
		val := p.RefreshTokenExpiresAt
		if val < 10_000_000_000 {
			val *= 1000
		}
		rfExp = &val
	} else {
		rfExp = ut.RefreshTokenExpiresAt
	}

	refreshed := &UserToken{
		UserAccessToken:       p.UserAccessToken,
		UserRefreshToken:      p.UserRefreshToken,
		UserId:                p.UserId,
		ExpiresAt:             expAt,
		RefreshTokenExpiresAt: rfExp,
	}
	if refreshed.UserRefreshToken == "" {
		refreshed.UserRefreshToken = ut.UserRefreshToken
	}

	if err := m.SetUserToken(ctx, refreshed); err != nil {
		return "", fmt.Errorf("failed to save refreshed user token: %w", err)
	}

	return refreshed.UserAccessToken, nil
}
