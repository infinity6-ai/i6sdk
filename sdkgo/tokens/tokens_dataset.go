package tokens

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccesscreate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefresh"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solution"
	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkcorez/reqsign"
)

const (
	// DatasetTokenPrefix is the key prefix for cached dataset access tokens.
	DatasetTokenPrefix = "i6_ds:"

	// DatasetRefreshPrefix is the key prefix for machine robot dataset refresh keys.
	DatasetRefreshPrefix = "i6_rf:"
)

func datasetTokenKey(dataset string) string {
	return DatasetTokenPrefix + dataset
}

func datasetRefreshKey(dataset string) string {
	return DatasetRefreshPrefix + dataset
}

// DatasetToken represents dataset authorization credentials.
type DatasetToken struct {
	Dataset     string       `json:"dataset"`
	AccessToken string       `json:"access_token"`
	ExpiresAt   int64        `json:"expires_at"` // epoch milliseconds
	Grants      grants.Grant `json:"grants,omitempty"`
	Solution    string       `json:"solution,omitempty"`
}

// DatasetTokenOptions configures dataset token derivation options.
type DatasetTokenOptions struct {
	Subsolution string
	Subgrants   grants.Grant
	ExpSeconds  int64
	Unbound     bool
}

// GetDatasetRefreshTokensMap returns the map of dataset IDs to machine robot refresh keys.
func (m *Manager) GetDatasetRefreshTokensMap(ctx context.Context) (map[string]string, error) {
	rawMap, err := m.store.ListPrefix(ctx, DatasetRefreshPrefix)
	if err != nil {
		return nil, fmt.Errorf("failed to list dataset refresh tokens: %w", err)
	}
	tokens := make(map[string]string, len(rawMap))
	for k, v := range rawMap {
		ds := strings.TrimPrefix(k, DatasetRefreshPrefix)
		tokens[ds] = v
	}
	return tokens, nil
}

// GetDatasetRefreshToken returns the machine robot Ed25519 refresh key for the given dataset.
func (m *Manager) GetDatasetRefreshToken(ctx context.Context, dataset string) (string, error) {
	if dataset == "" {
		return "", fmt.Errorf("dataset identifier cannot be empty")
	}
	val, err := m.store.Get(ctx, datasetRefreshKey(dataset))
	if err != nil {
		return "", fmt.Errorf("failed to get dataset refresh token for %q: %w", dataset, err)
	}
	return val, nil
}

// SetDatasetRefreshToken stores a machine robot Ed25519 refresh key for the given dataset,
// enforcing mutual exclusivity by evicting any user session, previous robot keys, and derived tokens.
func (m *Manager) SetDatasetRefreshToken(ctx context.Context, dataset string, key string) error {
	if dataset == "" {
		return fmt.Errorf("dataset identifier cannot be empty")
	}
	if key == "" {
		return m.RemoveDatasetRefreshToken(ctx, dataset)
	}
	// Mutual exclusivity: clear any user session
	if err := m.store.Delete(ctx, UserTokenKey); err != nil {
		return fmt.Errorf("failed to clear user session: %w", err)
	}
	// Exactly one robot key: clear any previous robot keys
	if err := m.store.DeletePrefix(ctx, DatasetRefreshPrefix); err != nil {
		return fmt.Errorf("failed to clear robot refresh tokens: %w", err)
	}
	// Clear any previous derived dataset tokens
	if err := m.store.DeletePrefix(ctx, DatasetTokenPrefix); err != nil {
		return fmt.Errorf("failed to clear derived dataset tokens: %w", err)
	}

	if err := m.store.Set(ctx, datasetRefreshKey(dataset), key); err != nil {
		return fmt.Errorf("failed to store dataset refresh token for %q: %w", dataset, err)
	}
	return nil
}

// RemoveDatasetRefreshToken deletes the stored refresh key for the given dataset.
func (m *Manager) RemoveDatasetRefreshToken(ctx context.Context, dataset string) error {
	if dataset == "" {
		return fmt.Errorf("dataset identifier cannot be empty")
	}
	if err := m.store.Delete(ctx, datasetRefreshKey(dataset)); err != nil {
		return fmt.Errorf("failed to delete dataset refresh token for %q: %w", dataset, err)
	}
	return nil
}

// GetDatasetTokensMap returns all cached dataset access tokens.
func (m *Manager) GetDatasetTokensMap(ctx context.Context) (map[string]*DatasetToken, error) {
	rawMap, err := m.store.ListPrefix(ctx, DatasetTokenPrefix)
	if err != nil {
		return nil, fmt.Errorf("failed to list dataset access tokens: %w", err)
	}
	tokens := make(map[string]*DatasetToken, len(rawMap))
	for k, v := range rawMap {
		ds := strings.TrimPrefix(k, DatasetTokenPrefix)
		var dt DatasetToken
		if err := json.Unmarshal([]byte(v), &dt); err == nil {
			tokens[ds] = &dt
		}
	}
	return tokens, nil
}

// GetDatasetToken returns the cached dataset access token for the target dataset.
func (m *Manager) GetDatasetToken(ctx context.Context, dataset string) (*DatasetToken, error) {
	if dataset == "" {
		return nil, fmt.Errorf("dataset identifier cannot be empty")
	}
	val, err := m.store.Get(ctx, datasetTokenKey(dataset))
	if err != nil {
		return nil, fmt.Errorf("failed to get dataset access token for %q: %w", dataset, err)
	}
	if strings.TrimSpace(val) == "" {
		return nil, nil
	}
	var dt DatasetToken
	if err := json.Unmarshal([]byte(val), &dt); err != nil {
		return nil, fmt.Errorf("failed to unmarshal dataset token for %q: %w", dataset, err)
	}
	return &dt, nil
}

// SetDatasetToken stores a cached dataset access token.
func (m *Manager) SetDatasetToken(ctx context.Context, dataset string, token *DatasetToken) error {
	if dataset == "" {
		return fmt.Errorf("dataset identifier cannot be empty")
	}
	if token == nil {
		return m.RemoveDatasetToken(ctx, dataset)
	}
	raw, err := json.Marshal(token)
	if err != nil {
		return fmt.Errorf("failed to marshal dataset token for %q: %w", dataset, err)
	}
	if err := m.store.Set(ctx, datasetTokenKey(dataset), string(raw)); err != nil {
		return fmt.Errorf("failed to store dataset token for %q: %w", dataset, err)
	}
	return nil
}

// RemoveDatasetToken removes the cached access token for the target dataset.
func (m *Manager) RemoveDatasetToken(ctx context.Context, dataset string) error {
	if dataset == "" {
		return fmt.Errorf("dataset identifier cannot be empty")
	}
	if err := m.store.Delete(ctx, datasetTokenKey(dataset)); err != nil {
		return fmt.Errorf("failed to delete dataset token for %q: %w", dataset, err)
	}
	return nil
}

// IsDatasetTokenExpired checks whether a dataset access token is expired or expiring within skewSeconds.
func (m *Manager) IsDatasetTokenExpired(token *DatasetToken, skewSeconds ...float64) bool {
	if token == nil || token.AccessToken == "" {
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

// RefreshDatasetAccessToken mints a fresh dataset access token using an Ed25519 refresh key.
func (m *Manager) RefreshDatasetAccessToken(ctx context.Context, dataset string, opts ...DatasetTokenOptions) (*DatasetToken, error) {
	if dataset == "" {
		return nil, fmt.Errorf("dataset identifier cannot be empty")
	}
	rfToken, err := m.GetDatasetRefreshToken(ctx, dataset)
	if err != nil {
		return nil, err
	}
	if strings.TrimSpace(rfToken) == "" {
		return nil, fmt.Errorf("no dataset refresh token found for %q", dataset)
	}

	privKey, err := parseEd25519PrivateKey(rfToken)
	if err != nil {
		return nil, fmt.Errorf("failed to parse ed25519 private key for dataset %q: %w", dataset, err)
	}

	var opt DatasetTokenOptions
	if len(opts) > 0 {
		opt = opts[0]
	}

	expSeconds := opt.ExpSeconds
	if expSeconds <= 0 {
		expSeconds = 300 // default 5-minute token
	}

	// Sign standalone RefreshAssertion (Type 3)
	var nonce [16]byte
	exp := uint64(time.Now().Unix() + expSeconds)
	assertion, err := reqsign.SignAssertion(privKey, "POST", "/api/userz/refresh-dataset", "", nil, exp, nonce, false)
	if err != nil {
		return nil, fmt.Errorf("failed to sign refresh assertion: %w", err)
	}
	sigHeader := assertion.Pack()

	if m.apis == nil {
		return nil, fmt.Errorf("cannot refresh dataset token: apis client not wired")
	}

	var subSol solution.Solution
	if opt.Subsolution != "" {
		if err := checked.Set(&subSol, opt.Subsolution); err != nil {
			return nil, fmt.Errorf("invalid subsolution %q: %w", opt.Subsolution, err)
		}
	}

	var ds lakedsz.Dataset
	if err := checked.Set(&ds, dataset); err != nil {
		return nil, fmt.Errorf("invalid dataset %q: %w", dataset, err)
	}

	refreshApi := &userapidatasettokenrefresh.Api{
		Req: &userapidatasettokenrefresh.Req{
			Headers: &userapidatasettokenrefresh.ReqHeaders{
				SignatureHeader: sigHeader,
			},
			Payload: &userapidatasettokenrefresh.ReqPayload{
				Dataset:     ds,
				Subsolution: subSol,
				Subgrants:   opt.Subgrants,
				ExpSeconds:  expSeconds,
				Unbound:     true,
			},
		},
	}

	status, err := m.apis.User().DatasetTokenRefresh(ctx, refreshApi)
	if err != nil || status < 200 || status >= 300 || refreshApi.Resp == nil || refreshApi.Resp.Payload == nil {
		return nil, fmt.Errorf("failed to refresh dataset token for %q (status %d): %w", dataset, status, err)
	}

	p := refreshApi.Resp.Payload
	expAt := p.ExpiresAt
	if 0 < expAt && expAt < 10_000_000_000 {
		expAt *= 1000
	}

	dt := &DatasetToken{
		Dataset:     p.Dataset.Optional().Or(""),
		AccessToken: p.AccessToken,
		ExpiresAt:   expAt,
		Grants:      p.Grants,
		Solution:    p.Solution.Optional().Or(""),
	}

	if err := m.SetDatasetToken(ctx, dataset, dt); err != nil {
		return nil, fmt.Errorf("failed to store refreshed dataset token: %w", err)
	}

	return dt, nil
}

// GetValidDatasetAccessToken returns an active dataset access token for the given dataset.
// If missing or expired:
// 1. Uses a robot Ed25519 refresh token if stored.
// 2. Otherwise derives a short-lived token using the valid user access token.
func (m *Manager) GetValidDatasetAccessToken(ctx context.Context, dataset string, skewSeconds ...float64) (string, error) {
	if dataset == "" {
		return "", fmt.Errorf("dataset identifier cannot be empty")
	}

	// 1. Fast read without lock
	dt, err := m.GetDatasetToken(ctx, dataset)
	if err != nil {
		return "", err
	}
	if dt != nil && !m.IsDatasetTokenExpired(dt, skewSeconds...) {
		return dt.AccessToken, nil
	}

	// 2. Slow path: synchronize under mutex
	m.datasetMu.Lock()
	defer m.datasetMu.Unlock()

	// Re-check under lock
	dt, err = m.GetDatasetToken(ctx, dataset)
	if err != nil {
		return "", err
	}
	if dt != nil && !m.IsDatasetTokenExpired(dt, skewSeconds...) {
		return dt.AccessToken, nil
	}

	// Mode A: Machine robot Ed25519 refresh token
	rfToken, err := m.GetDatasetRefreshToken(ctx, dataset)
	if err == nil && strings.TrimSpace(rfToken) != "" {
		refreshed, err := m.RefreshDatasetAccessToken(ctx, dataset)
		if err != nil {
			return "", fmt.Errorf("failed to refresh dataset token using robot key for %q: %w", dataset, err)
		}
		if refreshed != nil && refreshed.AccessToken != "" {
			return refreshed.AccessToken, nil
		}
		return "", fmt.Errorf("empty access token returned after refreshing dataset %q", dataset)
	}

	// Mode B: Derive via user access token
	userToken, err := m.GetValidAccessToken(ctx, skewSeconds...)
	if err != nil {
		return "", fmt.Errorf("failed to obtain user token for dataset derivation: %w", err)
	}
	if userToken == "" {
		return "", fmt.Errorf("no user token or robot key available to derive access token for dataset %q", dataset)
	}

	if m.apis == nil {
		return "", fmt.Errorf("cannot derive dataset token: apis client not wired")
	}

	var ds lakedsz.Dataset
	if err := checked.Set(&ds, dataset); err != nil {
		return "", fmt.Errorf("invalid dataset %q: %w", dataset, err)
	}

	deriveApi := &userapidatasettokenaccesscreate.Api{
		Req: &userapidatasettokenaccesscreate.Req{
			Params: &userapidatasettokenaccesscreate.ReqParams{
				Dataset: ds,
			},
			Headers: &userapidatasettokenaccesscreate.ReqHeaders{
				Authorization: "Bearer " + userToken,
			},
			Payload: &userapidatasettokenaccesscreate.ReqPayload{
				Grants: grants.All(),
			},
		},
	}

	status, err := m.apis.User().DatasetTokenAccessCreate(ctx, deriveApi)
	if err != nil || status < 200 || status >= 300 || deriveApi.Resp == nil || deriveApi.Resp.Payload == nil {
		return "", fmt.Errorf("failed to derive dataset token for %q (status %d): %w", dataset, status, err)
	}

	p := deriveApi.Resp.Payload
	expAt := p.ExpiresAt
	if 0 < expAt && expAt < 10_000_000_000 {
		expAt *= 1000
	}

	dt = &DatasetToken{
		Dataset:     p.Dataset.Optional().Or(""),
		AccessToken: p.AccessToken,
		ExpiresAt:   expAt,
		Grants:      p.Grants,
		Solution:    p.Solution.Optional().Or(""),
	}

	if err := m.SetDatasetToken(ctx, dataset, dt); err != nil {
		return "", fmt.Errorf("failed to cache derived dataset token: %w", err)
	}

	return dt.AccessToken, nil
}
