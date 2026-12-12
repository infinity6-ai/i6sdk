package tokens

import (
	"context"
	"crypto/ed25519"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapitokencheck"
	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
)

// IngestTokenType represents the identified type of an ingested token.
type IngestTokenType string

const (
	TokenTypeUserAccess     IngestTokenType = "user_access"
	TokenTypeUserRefresh    IngestTokenType = "user_refresh"
	TokenTypeDatasetRefresh IngestTokenType = "dataset_refresh"
	TokenTypeDatasetBearer  IngestTokenType = "dataset_bearer"
)

// IngestResult represents the outcome of an IngestToken operation.
type IngestResult struct {
	Type      IngestTokenType `json:"type"`
	Dataset   string          `json:"dataset,omitempty"`
	UserId    string          `json:"user_id,omitempty"`
	ExpiresAt int64           `json:"expires_at,omitempty"`
}

// IngestOptions configures token ingestion.
type IngestOptions struct {
	Dataset string
	Offline bool
}

// IngestToken inspects a token string, automatically determines its type,
// stores it in the token store following mutual exclusivity rules, and returns metadata.
// When opts.Offline is true, it performs offline parsing without attempting server network calls.
func (m *Manager) IngestToken(ctx context.Context, tokenStr string, options ...IngestOptions) (*IngestResult, error) {
	tokenStr = strings.TrimSpace(tokenStr)
	if tokenStr == "" {
		return nil, fmt.Errorf("token string cannot be empty")
	}

	var opts IngestOptions
	if len(options) > 0 {
		opts = options[0]
	}
	targetDs := strings.TrimSpace(opts.Dataset)

	// 1. Check if token is an Ed25519 dataset refresh key (JSON, base64url, hex, raw)
	if _, err := parseEd25519PrivateKey(tokenStr); err == nil {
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
		return &IngestResult{
			Type:    TokenTypeDatasetRefresh,
			Dataset: targetDs,
		}, nil
	}

	// 2. Check if token can be validated via server APIs unless offline mode is requested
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
					return nil, fmt.Errorf("failed to store user access token: %w", err)
				}
				return &IngestResult{
					Type:      TokenTypeUserAccess,
					UserId:    diag.UserId,
					ExpiresAt: expAt,
				}, nil
			}

			ds := diag.Dataset
			if ds == "" {
				ds = targetDs
			}
			if ds != "" {
				dt := &DatasetToken{
					Dataset:     ds,
					AccessToken: tokenStr,
					ExpiresAt:   expAt,
					Grants:      grants.Grant(diag.Grants),
				}
				if err := m.SetDatasetToken(ctx, ds, dt); err != nil {
					return nil, fmt.Errorf("failed to store dataset bearer token: %w", err)
				}
				return &IngestResult{
					Type:      TokenTypeDatasetBearer,
					Dataset:   ds,
					ExpiresAt: expAt,
				}, nil
			}
		}

		// 3. Check if token is an opaque user refresh token
		refreshApi := &userapiauthrefresh.Api{
			Req: &userapiauthrefresh.Req{
				Payload: &userapiauthrefresh.ReqPayload{
					RefreshToken: tokenStr,
				},
			},
		}
		rStatus, rErr := m.apis.User().AuthRefresh(ctx, refreshApi)
		if rErr == nil && rStatus == 200 && refreshApi.Resp != nil && refreshApi.Resp.Payload != nil {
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
			}
			ut := &UserToken{
				UserAccessToken:       p.UserAccessToken,
				UserRefreshToken:      p.UserRefreshToken,
				UserId:                p.UserId,
				ExpiresAt:             expAt,
				RefreshTokenExpiresAt: rfExp,
			}
			if err := m.SetUserToken(ctx, ut); err != nil {
				return nil, fmt.Errorf("failed to store refreshed user token: %w", err)
			}
			return &IngestResult{
				Type:      TokenTypeUserRefresh,
				ExpiresAt: expAt,
			}, nil
		}
	}

	// 4. Offline JWT inspection heuristic (when APIs are unavailable or mock offline)
	parts := strings.Split(tokenStr, ".")
	if len(parts) == 3 {
		payloadB64 := parts[1]
		if rem := len(payloadB64) % 4; rem != 0 {
			payloadB64 += strings.Repeat("=", 4-rem)
		}
		rawBytes, err := base64.URLEncoding.DecodeString(payloadB64)
		if err == nil {
			var claims map[string]any
			if err := json.Unmarshal(rawBytes, &claims); err == nil {
				expAt := int64(0)
				if expVal, ok := claims["exp"].(float64); ok {
					expAt = int64(expVal)
					if expAt < 10_000_000_000 {
						expAt *= 1000
					}
				}

				if dsVal, ok := claims["dataset"].(string); ok && dsVal != "" {
					dt := &DatasetToken{
						Dataset:     dsVal,
						AccessToken: tokenStr,
						ExpiresAt:   expAt,
					}
					if err := m.SetDatasetToken(ctx, dsVal, dt); err != nil {
						return nil, fmt.Errorf("failed to store dataset bearer token: %w", err)
					}
					return &IngestResult{
						Type:      TokenTypeDatasetBearer,
						Dataset:   dsVal,
						ExpiresAt: expAt,
					}, nil
				}

				uid := ""
				if sub, ok := claims["sub"].(string); ok {
					uid = sub
				} else if u, ok := claims["user_id"].(string); ok {
					uid = u
				}
				if uid != "" {
					ut := &UserToken{
						UserAccessToken: tokenStr,
						UserId:          uid,
						ExpiresAt:       expAt,
					}
					if err := m.SetUserToken(ctx, ut); err != nil {
						return nil, fmt.Errorf("failed to store user access token: %w", err)
					}
					return &IngestResult{
						Type:      TokenTypeUserAccess,
						UserId:    uid,
						ExpiresAt: expAt,
					}, nil
				}
			}
		}
	}

	// 5. Default fallback based on target dataset parameter
	if targetDs != "" {
		dt := &DatasetToken{
			Dataset:     targetDs,
			AccessToken: tokenStr,
		}
		if err := m.SetDatasetToken(ctx, targetDs, dt); err != nil {
			return nil, fmt.Errorf("failed to store dataset bearer token: %w", err)
		}
		return &IngestResult{
			Type:    TokenTypeDatasetBearer,
			Dataset: targetDs,
		}, nil
	}

	// Fallback as user access token
	ut := &UserToken{
		UserAccessToken: tokenStr,
	}
	if err := m.SetUserToken(ctx, ut); err != nil {
		return nil, fmt.Errorf("failed to store user access token: %w", err)
	}
	return &IngestResult{
		Type: TokenTypeUserAccess,
	}, nil
}

// parseEd25519PrivateKey parses an Ed25519 private key from various input representations:
// - JSON string containing {"priv_key": ...} or {"private_key": ...}
// - Base64URL string (raw 32-byte seed or 64-byte private key)
// - Hex string
func parseEd25519PrivateKey(keyInput string) (ed25519.PrivateKey, error) {
	keyInput = strings.TrimSpace(keyInput)
	if keyInput == "" {
		return nil, fmt.Errorf("private key cannot be empty")
	}

	// Try JSON unmarshal
	if strings.HasPrefix(keyInput, "{") && strings.HasSuffix(keyInput, "}") {
		var d map[string]any
		if err := json.Unmarshal([]byte(keyInput), &d); err == nil {
			if pk, ok := d["priv_key"].(string); ok && pk != "" {
				keyInput = strings.TrimSpace(pk)
			} else if pk, ok := d["private_key"].(string); ok && pk != "" {
				keyInput = strings.TrimSpace(pk)
			}
		}
	}

	// Try Base64URL decode
	rawBytes, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(keyInput, "="))
	if err != nil {
		// Try standard Base64
		rawBytes, err = base64.StdEncoding.DecodeString(keyInput)
		if err != nil {
			// Try hex
			rawBytes, err = hex.DecodeString(keyInput)
			if err != nil {
				// Treat as raw bytes
				rawBytes = []byte(keyInput)
			}
		}
	}

	if len(rawBytes) == ed25519.PrivateKeySize {
		return ed25519.PrivateKey(rawBytes), nil
	}
	if len(rawBytes) == ed25519.SeedSize {
		return ed25519.NewKeyFromSeed(rawBytes), nil
	}

	return nil, fmt.Errorf("invalid ed25519 private key length: expected %d (seed) or %d bytes, got %d",
		ed25519.SeedSize, ed25519.PrivateKeySize, len(rawBytes))
}

// Register inspects a token string, automatically determines its type,
// stores it in the token store following mutual exclusivity rules, and returns metadata.
func (m *Manager) Register(ctx context.Context, tokenStr string, options ...IngestOptions) (*IngestResult, error) {
	return m.IngestToken(ctx, tokenStr, options...)
}

func (m *Manager) executeTokensRegister(ctx context.Context, f *tokenzregister.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("tokens: register input is required")
	}
	tokenStr := strings.TrimSpace(f.Req.Input.Token)
	if tokenStr == "" {
		return 400, fmt.Errorf("tokens: token string cannot be empty")
	}

	res, err := m.IngestToken(ctx, tokenStr, IngestOptions{
		Dataset: strings.TrimSpace(f.Req.Input.Dataset),
		Offline: f.Req.Input.Offline,
	})
	if err != nil {
		return 500, fmt.Errorf("tokens: register failed: %w", err)
	}

	target := res.Dataset
	if target == "" {
		target = res.UserId
	}

	f.Resp = &tokenzregister.Resp{
		Output: &tokenzregister.RespOutput{
			Type:      string(res.Type),
			Target:    target,
			Dataset:   res.Dataset,
			UserId:    res.UserId,
			ExpiresAt: res.ExpiresAt,
		},
	}
	return 200, nil
}
