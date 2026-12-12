package tokens

import (
	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
)

const (
	// UserTokenKey is the persistence key for human user credentials.
	UserTokenKey = "i6_user_user_token"

	// DatasetTokenPrefix is the persistence key prefix for cached dataset access tokens.
	DatasetTokenPrefix = "i6_ds:"

	// DatasetRefreshPrefix is the persistence key prefix for machine robot dataset refresh keys.
	DatasetRefreshPrefix = "i6_rf:"

	// DefaultSkewSeconds is the default clock skew allowance (30 seconds) applied before token expiration.
	DefaultSkewSeconds = 30.0
)

// IngestTokenType represents the identified category of an ingested token.
type IngestTokenType string

const (
	TokenTypeUserAccess     IngestTokenType = "user_access"
	TokenTypeUserRefresh    IngestTokenType = "user_refresh"
	TokenTypeDatasetRefresh IngestTokenType = "dataset_refresh"
	TokenTypeDatasetBearer  IngestTokenType = "dataset_bearer"
)

// UserToken represents human user authentication credentials.
type UserToken struct {
	UserAccessToken       string `json:"user_access_token"`
	UserRefreshToken      string `json:"user_refresh_token,omitempty"`
	UserId                string `json:"user_id,omitempty"`
	ExpiresAt             int64  `json:"expires_at,omitempty"`               // epoch milliseconds
	RefreshTokenExpiresAt *int64 `json:"refresh_token_expires_at,omitempty"` // epoch milliseconds
}

// DatasetToken represents scoped dataset authorization credentials.
type DatasetToken struct {
	Dataset     string       `json:"dataset"`
	AccessToken string       `json:"access_token"`
	ExpiresAt   int64        `json:"expires_at"` // epoch milliseconds
	Grants      grants.Grant `json:"grants,omitempty"`
	Solution    string       `json:"solution,omitempty"`
}

// DatasetTokenOptions configures dataset token derivation and attenuation.
type DatasetTokenOptions struct {
	Subsolution string
	Subgrants   grants.Grant
	ExpSeconds  int64
	Unbound     bool
}

// IngestResult represents the metadata outcome of a token ingestion operation.
type IngestResult struct {
	Type      IngestTokenType `json:"type"`
	Dataset   string          `json:"dataset,omitempty"`
	UserId    string          `json:"user_id,omitempty"`
	ExpiresAt int64           `json:"expires_at,omitempty"`
}

// IngestOptions configures token ingestion behavior.
type IngestOptions struct {
	Dataset string
	Offline bool
}
