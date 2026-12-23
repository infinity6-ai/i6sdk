package tokens

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapitokencheck"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Options configures a Manager instance.
type Options struct {
	Store        Store
	Apis         *sdkspecz.SdkApis
	InitialToken string
}

// Manager orchestrates token persistence, silent renewals, mutual exclusivity, and derivation.
type Manager struct {
	store        Store
	apis         *sdkspecz.SdkApis
	initialToken string

	refreshMu sync.Mutex
	datasetMu sync.Mutex
}

// NewManager creates an initialized token Manager.
func NewManager(opts Options) *Manager {
	store := opts.Store
	if store == nil {
		store = NewMemoryStore()
	}
	return &Manager{
		store:        store,
		apis:         opts.Apis,
		initialToken: opts.InitialToken,
	}
}

// Token satisfies the client.TokenProvider interface, returning a valid access token.
func (m *Manager) Token(ctx context.Context) (string, error) {
	return m.GetValidAccessToken(ctx)
}

// Store returns the underlying token persistence store.
func (m *Manager) Store() Store {
	return m.store
}

// SetStore updates the token persistence store.
func (m *Manager) SetStore(s Store) {
	m.store = s
}

// ClearTokens deletes all stored human user tokens and machine dataset tokens.
func (m *Manager) ClearTokens(ctx context.Context) error {
	if err := m.RemoveUserToken(ctx); err != nil {
		return err
	}
	if err := m.store.DeletePrefix(ctx, DatasetTokenPrefix); err != nil {
		return fmt.Errorf("failed to delete dataset tokens: %w", err)
	}
	if err := m.store.DeletePrefix(ctx, DatasetRefreshPrefix); err != nil {
		return fmt.Errorf("failed to delete dataset refresh tokens: %w", err)
	}
	return nil
}

// GetUserToken retrieves the stored user credentials if present.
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

// SetUserToken stores human user credentials, clearing any machine robot keys (mutual exclusivity).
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

// RemoveUserToken deletes the stored user credentials.
func (m *Manager) RemoveUserToken(ctx context.Context) error {
	if err := m.store.Delete(ctx, UserTokenKey); err != nil {
		return fmt.Errorf("failed to delete user token from store: %w", err)
	}
	return nil
}

// IsAccessTokenExpired checks whether the user access token is expired or expiring within DefaultSkewSeconds.
// Without expires_at it uses the JWT exp; a JWT without exp never expires (as in userz).
func (m *Manager) IsAccessTokenExpired(token *UserToken) bool {
	if token == nil || token.UserAccessToken == "" {
		return true
	}
	expiresAt := userTokenExpiresAtMs(token)
	if expiresAt == 0 {
		return false // no expiration known: a JWT without exp never expires, and the server decides
	}
	nowMs := time.Now().UnixMilli()
	return nowMs >= (expiresAt - int64(DefaultSkewSeconds*1000))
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

// GetValidAccessToken returns an active user access token, silently refreshing via refresh token if expired.
func (m *Manager) GetValidAccessToken(ctx context.Context) (string, error) {
	// 1. Fast path without lock
	ut, err := m.GetUserToken(ctx)
	if err != nil {
		return "", err
	}
	if ut != nil && !m.IsAccessTokenExpired(ut) {
		return ut.UserAccessToken, nil
	}

	if ut == nil {
		if m.initialToken != "" {
			return m.initialToken, nil
		}
		return "", nil
	}

	// 2. Slow path under lock
	m.refreshMu.Lock()
	defer m.refreshMu.Unlock()

	// Re-check under lock
	ut, err = m.GetUserToken(ctx)
	if err != nil {
		return "", err
	}
	if ut != nil && !m.IsAccessTokenExpired(ut) {
		return ut.UserAccessToken, nil
	}

	if ut == nil || ut.UserRefreshToken == "" || m.IsRefreshTokenExpired(ut) {
		if m.initialToken != "" {
			return m.initialToken, nil
		}
		return "", nil
	}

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
		return "", fmt.Errorf("failed to persist refreshed user token: %w", err)
	}

	return refreshed.UserAccessToken, nil
}

// ImportToken inspects a token string, automatically determines its type,
// stores it in the token store following mutual exclusivity rules, and returns metadata.
func (m *Manager) ImportToken(ctx context.Context, tokenStr string, opts ImportOptions) (*TokenInfo, error) {
	tokenStr = strings.TrimSpace(tokenStr)
	if tokenStr == "" {
		return nil, fmt.Errorf("token string cannot be empty")
	}

	targetDs := strings.TrimSpace(opts.Dataset)

	// 1. Check if token is an Ed25519 dataset refresh key
	if _, err := ParseEd25519PrivateKey(tokenStr); err == nil {
		if targetDs == "" && strings.HasPrefix(tokenStr, "{") {
			var d map[string]any
			if err := json.Unmarshal([]byte(tokenStr), &d); err == nil {
				if ds, ok := d["dataset"].(string); ok && ds != "" {
					targetDs = ds
				}
			}
		}
		if targetDs == "" {
			return nil, fmt.Errorf("dataset identifier is required for dataset refresh token")
		}
		if err := m.SetDatasetRefreshToken(ctx, targetDs, tokenStr); err != nil {
			return nil, fmt.Errorf("failed to store dataset refresh token: %w", err)
		}
		return &TokenInfo{
			Type:    TokenTypeDatasetRefresh,
			Dataset: targetDs,
		}, nil
	}

	// 2. Validate via server APIs unless offline mode
	if !opts.Offline && m.apis != nil {
		checkApi := &userapitokencheck.Api{
			Req: &userapitokencheck.Req{
				Payload: &userapitokencheck.ReqPayload{
					Token: tokenStr,
				},
			},
		}
		status, err := m.apis.User().TokenCheck(ctx, checkApi)
		if err == nil && status == 200 && checkApi.Resp != nil && checkApi.Resp.Payload != nil {
			diag := checkApi.Resp.Payload.Diagnostics
			expAt := diag.ExpiresAt
			if 0 < expAt && expAt < 10_000_000_000 {
				expAt *= 1000
			}

			if diag.UserId != "" {
				ut := &UserToken{
					UserAccessToken: tokenStr,
					UserId:          diag.UserId,
					ExpiresAt:       expAt,
				}
				if err := m.SetUserToken(ctx, ut); err != nil {
					return nil, fmt.Errorf("failed to store verified user token: %w", err)
				}
				return &TokenInfo{
					Type:      TokenTypeUserAccess,
					UserId:    diag.UserId,
					ExpiresAt: expAt,
				}, nil
			}

			if diag.Dataset != "" {
				dt := &DatasetToken{
					Dataset:     diag.Dataset,
					AccessToken: tokenStr,
					ExpiresAt:   expAt,
				}
				if err := m.SetDatasetToken(ctx, dt); err != nil {
					return nil, fmt.Errorf("failed to store verified dataset token: %w", err)
				}
				return &TokenInfo{
					Type:      TokenTypeDatasetBearer,
					Dataset:   diag.Dataset,
					ExpiresAt: expAt,
				}, nil
			}
		}
	}

	// 3. Not verified by the server (offline, or the check failed): a token given with a dataset
	// is that dataset's bearer token, so it never replaces the user's session token.
	if targetDs != "" {
		if err := m.SetDatasetToken(ctx, &DatasetToken{Dataset: targetDs, AccessToken: tokenStr}); err != nil {
			return nil, fmt.Errorf("failed to store fallback dataset token: %w", err)
		}
		return &TokenInfo{
			Type:    TokenTypeDatasetBearer,
			Dataset: targetDs,
		}, nil
	}

	// 4. Fallback: treat as human user access token
	ut := &UserToken{
		UserAccessToken: tokenStr,
	}
	if err := m.SetUserToken(ctx, ut); err != nil {
		return nil, fmt.Errorf("failed to store fallback user token: %w", err)
	}

	return &TokenInfo{
		Type: TokenTypeUserAccess,
	}, nil
}
