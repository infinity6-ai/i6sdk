package tokens

import (
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"strings"
)

// Expiry follows userz (i6userz authz): a user JWT is expired only when it carries an exp in
// the past, so a JWT without exp never expires; a dataset access token always carries its exp
// inside the token. When a stored token has no expires_at, these read it from the token itself.

// datasetAccessTokenType is the token type in the low nibble of a dataset access token's byte 0.
const datasetAccessTokenType = 1

// JwtExpiresAtMs returns the exp claim of a JWT in epoch milliseconds, or 0 when the token is not
// a JWT or has no exp.
func JwtExpiresAtMs(tok string) int64 {
	parts := strings.Split(tok, ".")
	if len(parts) != 3 {
		return 0
	}
	raw, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(parts[1], "="))
	if err != nil {
		return 0
	}
	var claims struct {
		Exp json.Number `json:"exp"`
	}
	if err := json.Unmarshal(raw, &claims); err != nil {
		return 0
	}
	exp, err := claims.Exp.Int64()
	if err != nil || exp <= 0 {
		return 0
	}
	return toMs(exp)
}

// DatasetTokenExpiresAtMs returns the expiration of a dataset access token in epoch milliseconds,
// read from the token: base64url bytes, byte 0 type 1, bytes 1-4 big-endian uint32 unix seconds
// (i6userz token/token_dataset.go). A dataset token in JWT form falls back to its exp claim.
// Returns 0 when the expiration cannot be read.
func DatasetTokenExpiresAtMs(tok string) int64 {
	if exp := JwtExpiresAtMs(tok); exp > 0 {
		return exp
	}
	raw, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(tok, "="))
	// Smallest dataset access token is 106 bytes (version, exp, grants, solutions, dataset, key, labels, signature).
	if err != nil || len(raw) < 106 || raw[0]&0x0F != datasetAccessTokenType {
		return 0
	}
	exp := binary.BigEndian.Uint32(raw[1:5])
	if exp == 0 {
		return 0
	}
	return int64(exp) * 1000
}

// userTokenExpiresAtMs is the user token's expires_at, or its JWT exp when expires_at is not set.
func userTokenExpiresAtMs(token *UserToken) int64 {
	if token.ExpiresAt > 0 {
		return token.ExpiresAt
	}
	return JwtExpiresAtMs(token.UserAccessToken)
}

// datasetTokenExpiresAtMs is the dataset token's expires_at, or the exp inside the token when
// expires_at is not set.
func datasetTokenExpiresAtMs(token *DatasetToken) int64 {
	if token.ExpiresAt > 0 {
		return token.ExpiresAt
	}
	return DatasetTokenExpiresAtMs(token.AccessToken)
}

// toMs turns a unix timestamp in seconds into milliseconds; values already in milliseconds stay.
func toMs(ts int64) int64 {
	if ts < 10_000_000_000 {
		return ts * 1000
	}
	return ts
}
