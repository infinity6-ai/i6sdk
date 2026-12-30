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

func datasetTokenKey(dataset string) string {
	return DatasetTokenPrefix + dataset
}

func datasetRefreshKey(dataset string) string {
	return DatasetRefreshPrefix + dataset
}

// GetDatasetToken retrieves a stored dataset token for the specified dataset.
func (m *Manager) GetDatasetToken(ctx context.Context, dataset string) (*DatasetToken, error) {
	val, err := m.store.Get(ctx, datasetTokenKey(dataset))
	if err != nil {
		return nil, fmt.Errorf("failed to get dataset token for %q from store: %w", dataset, err)
	}
	if strings.TrimSpace(val) == "" {
		return nil, nil
	}
	var token DatasetToken
	if err := json.Unmarshal([]byte(val), &token); err != nil {
		return nil, fmt.Errorf("failed to unmarshal dataset token for %q: %w", dataset, err)
	}
	return &token, nil
}

// SetDatasetToken stores a dataset token in the underlying token store.
func (m *Manager) SetDatasetToken(ctx context.Context, token *DatasetToken) error {
	if token == nil || token.Dataset == "" {
		return fmt.Errorf("invalid dataset token: dataset identifier cannot be empty")
	}
	raw, err := json.Marshal(token)
	if err != nil {
		return fmt.Errorf("failed to marshal dataset token: %w", err)
	}
	if err := m.store.Set(ctx, datasetTokenKey(token.Dataset), string(raw)); err != nil {
		return fmt.Errorf("failed to store dataset token: %w", err)
	}
	return nil
}

// DeleteDatasetToken removes a dataset token from the token store.
func (m *Manager) DeleteDatasetToken(ctx context.Context, dataset string) error {
	if err := m.store.Delete(ctx, datasetTokenKey(dataset)); err != nil {
		return fmt.Errorf("failed to delete dataset token for %q: %w", dataset, err)
	}
	return nil
}

// RemoveDatasetToken deletes the stored token for the given dataset (alias for DeleteDatasetToken).
func (m *Manager) RemoveDatasetToken(ctx context.Context, dataset string) error {
	return m.DeleteDatasetToken(ctx, dataset)
}

// GetDatasetTokensMap returns a map of dataset IDs to cached DatasetToken objects.
func (m *Manager) GetDatasetTokensMap(ctx context.Context) (map[string]*DatasetToken, error) {
	rawMap, err := m.store.ListPrefix(ctx, DatasetTokenPrefix)
	if err != nil {
		return nil, fmt.Errorf("failed to list dataset tokens: %w", err)
	}
	res := make(map[string]*DatasetToken, len(rawMap))
	for k, v := range rawMap {
		ds := strings.TrimPrefix(k, DatasetTokenPrefix)
		var token DatasetToken
		if err := json.Unmarshal([]byte(v), &token); err == nil {
			res[ds] = &token
		}
	}
	return res, nil
}

// GetDatasetRefreshToken retrieves a machine robot Ed25519 refresh key for a dataset.
func (m *Manager) GetDatasetRefreshToken(ctx context.Context, dataset string) (string, error) {
	val, err := m.store.Get(ctx, datasetRefreshKey(dataset))
	if err != nil {
		return "", fmt.Errorf("failed to get dataset refresh token for %q: %w", dataset, err)
	}
	return val, nil
}

// RemoveDatasetRefreshToken deletes the stored refresh key for the given dataset.
func (m *Manager) RemoveDatasetRefreshToken(ctx context.Context, dataset string) error {
	if err := m.store.Delete(ctx, datasetRefreshKey(dataset)); err != nil {
		return fmt.Errorf("failed to delete dataset refresh token for %q: %w", dataset, err)
	}
	return nil
}

// SetDatasetRefreshToken stores a machine robot Ed25519 refresh key and clears human user tokens (mutual exclusivity).
func (m *Manager) SetDatasetRefreshToken(ctx context.Context, dataset, refreshKey string) error {
	if dataset == "" {
		return fmt.Errorf("dataset identifier cannot be empty")
	}
	// Mutual exclusivity: clear human user credentials
	if err := m.RemoveUserToken(ctx); err != nil {
		return fmt.Errorf("failed to remove user token on robot key assignment: %w", err)
	}
	if err := m.DeleteDatasetToken(ctx, dataset); err != nil {
		return fmt.Errorf("failed to remove cached dataset token on robot key assignment: %w", err)
	}

	if err := m.store.Set(ctx, datasetRefreshKey(dataset), refreshKey); err != nil {
		return fmt.Errorf("failed to store dataset refresh token for %q: %w", dataset, err)
	}
	return nil
}

// GetDatasetRefreshTokensMap returns a map of dataset IDs to machine robot refresh keys.
func (m *Manager) GetDatasetRefreshTokensMap(ctx context.Context) (map[string]string, error) {
	rawMap, err := m.store.ListPrefix(ctx, DatasetRefreshPrefix)
	if err != nil {
		return nil, fmt.Errorf("failed to list dataset refresh tokens: %w", err)
	}
	res := make(map[string]string, len(rawMap))
	for k, v := range rawMap {
		ds := strings.TrimPrefix(k, DatasetRefreshPrefix)
		res[ds] = v
	}
	return res, nil
}

// IsDatasetTokenExpired checks whether a dataset token is expired or expiring within DefaultSkewSeconds.
// Without expires_at it reads the exp inside the token (as userz does).
func (m *Manager) IsDatasetTokenExpired(token *DatasetToken) bool {
	if token == nil || token.AccessToken == "" {
		return true
	}
	expiresAt := datasetTokenExpiresAtMs(token)
	if expiresAt == 0 {
		return false // no expiration known: a JWT without exp never expires, and the server decides
	}
	nowMs := time.Now().UnixMilli()
	return nowMs >= (expiresAt - int64(DefaultSkewSeconds*1000))
}

// refreshAssertionSeconds is how long the signed refresh assertion stays valid.
const refreshAssertionSeconds = 300

// RefreshDatasetAccessToken derives a new dataset access token using a machine robot Ed25519 private key.
func (m *Manager) RefreshDatasetAccessToken(ctx context.Context, dataset string, opts DatasetTokenOptions) (*DatasetToken, error) {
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

	privKey, err := ParseEd25519PrivateKey(rfToken)
	if err != nil {
		return nil, fmt.Errorf("failed to parse ed25519 private key for dataset %q: %w", dataset, err)
	}

	// The signed assertion is valid for refreshAssertionSeconds. The access token's lifetime is
	// opts.ExpSeconds: 0 lets userz pick its default (1 hour), as sdkpy does.
	var nonce [16]byte
	exp := uint64(time.Now().Unix() + refreshAssertionSeconds)
	assertion, err := reqsign.SignAssertion(privKey, "POST", "/api/userz/refresh-dataset", "", nil, exp, nonce, false)
	if err != nil {
		return nil, fmt.Errorf("failed to sign refresh assertion: %w", err)
	}
	sigHeader := assertion.Pack()

	if m.apis == nil {
		return nil, fmt.Errorf("cannot refresh dataset token: apis client not wired")
	}

	var subSol solution.Solution
	if opts.Subsolution != "" {
		if err := checked.Set(&subSol, opts.Subsolution); err != nil {
			return nil, fmt.Errorf("invalid subsolution %q: %w", opts.Subsolution, err)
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
				Subgrants:   opts.Subgrants,
				ExpSeconds:  opts.ExpSeconds,
				Unbound:     opts.Unbound,
			},
		},
	}

	status, err := m.apis.User().DatasetTokenRefresh(ctx, refreshApi)
	if err != nil || status < 200 || status >= 300 || refreshApi.Resp == nil || refreshApi.Resp.Payload == nil {
		return nil, fmt.Errorf("failed to refresh dataset access token for %q (status %d): %w", dataset, status, err)
	}

	p := refreshApi.Resp.Payload
	expAt := p.ExpiresAt
	if 0 < expAt && expAt < 10_000_000_000 {
		expAt *= 1000
	}

	dt := &DatasetToken{
		Dataset:     dataset,
		AccessToken: p.AccessToken,
		ExpiresAt:   expAt,
		Grants:      p.Grants,
		Solution:    p.Solution.Optional().Or(""),
	}

	if err := m.SetDatasetToken(ctx, dt); err != nil {
		return nil, fmt.Errorf("failed to persist refreshed dataset token: %w", err)
	}

	return dt, nil
}

// GetValidDatasetAccessToken returns an active dataset access token, silently deriving or renewing if expired.
func (m *Manager) GetValidDatasetAccessToken(ctx context.Context, dataset string) (string, error) {
	if dataset == "" {
		return "", fmt.Errorf("dataset identifier cannot be empty")
	}

	// 1. Fast read without lock
	dt, err := m.GetDatasetToken(ctx, dataset)
	if err != nil {
		return "", err
	}
	if dt != nil && !m.IsDatasetTokenExpired(dt) {
		return dt.AccessToken, nil
	}

	// 2. Slow path under lock
	m.datasetMu.Lock()
	defer m.datasetMu.Unlock()

	// Re-check under lock
	dt, err = m.GetDatasetToken(ctx, dataset)
	if err != nil {
		return "", err
	}
	if dt != nil && !m.IsDatasetTokenExpired(dt) {
		return dt.AccessToken, nil
	}

	// Mode A: Machine robot Ed25519 refresh token
	rfToken, err := m.GetDatasetRefreshToken(ctx, dataset)
	if err == nil && strings.TrimSpace(rfToken) != "" {
		// Unbound: the client sends the token as a plain bearer and never signs requests; userz
		// refuses a key-bound token used that way. sdkpy asks for unbound tokens too.
		refreshed, err := m.RefreshDatasetAccessToken(ctx, dataset, DatasetTokenOptions{Unbound: true})
		if err != nil {
			return "", fmt.Errorf("failed to refresh dataset token using robot key for %q: %w", dataset, err)
		}
		if refreshed != nil && refreshed.AccessToken != "" {
			return refreshed.AccessToken, nil
		}
		return "", fmt.Errorf("empty access token returned after refreshing dataset %q", dataset)
	}

	// Mode B: Derive via user access token
	userToken, err := m.GetValidAccessToken(ctx)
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
	if p.AccessToken == "" {
		return "", fmt.Errorf("empty access token returned after deriving dataset %q", dataset)
	}
	expAt := p.ExpiresAt
	if 0 < expAt && expAt < 10_000_000_000 {
		expAt *= 1000
	}

	dt = &DatasetToken{
		Dataset:     p.Dataset.Optional().Or(dataset),
		AccessToken: p.AccessToken,
		ExpiresAt:   expAt,
		Grants:      p.Grants,
		Solution:    p.Solution.Optional().Or(""),
	}

	if err := m.SetDatasetToken(ctx, dt); err != nil {
		return "", fmt.Errorf("failed to persist derived dataset token: %w", err)
	}

	return dt.AccessToken, nil
}
