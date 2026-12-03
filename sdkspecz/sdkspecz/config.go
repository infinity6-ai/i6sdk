package sdkspecz

// UrlConfig specifies the endpoint URLs for Infinity6 backend services.
type UrlConfig struct {
	// Decsuite is the base endpoint URL for the Decision Suite backend.
	Decsuite string `json:"decsuite,omitempty"`
	// Tfinfer is the base endpoint URL for TensorFlow ML inference.
	Tfinfer  string `json:"tfinfer,omitempty"`
	// Userz is the base endpoint URL for user authentication and tokens.
	Userz    string `json:"userz,omitempty"`
}

// SdkConfig holds the configuration options for the Infinity6 SDK.
type SdkConfig struct {
	// Token is an optional static initial bearer token.
	Token       string    `json:"token,omitempty"`
	// App is an optional client application identifier.
	App         string    `json:"app,omitempty"`
	// Urls specifies the backend service endpoint URLs.
	Urls        UrlConfig `json:"urls,omitempty"`
	// CacheUrl is the base storage URL for SQLite models and dashboards cache.
	CacheUrl    string    `json:"cache_url,omitempty"`
	// MemoryCache enables purely ephemeral in-memory SQLite and token storage.
	MemoryCache bool      `json:"memory_cache,omitempty"`
}

// DefaultUrls contains the default production service endpoints.
var DefaultUrls = UrlConfig{
	Decsuite: "https://decsuite.app.rs.infinity6.ai",
	Tfinfer:  "https://tfinfer.app.lb.infinity6.ai",
	Userz:    "https://userz.app.rs.infinity6.ai",
}

// SandboxUrls contains the sandbox service endpoints.
var SandboxUrls = UrlConfig{
	Decsuite: "https://decsuite.sandbox.rs.infinity6.ai",
	Tfinfer:  "https://tfinfer.sandbox.lb.infinity6.ai",
	Userz:    "https://userz.sandbox.rs.infinity6.ai",
}

// StagingUrls contains the staging service endpoints.
var StagingUrls = UrlConfig{
	Decsuite: "https://decsuite.staging.rs.infinity6.ai",
	Tfinfer:  "https://tfinfer.staging.lb.infinity6.ai",
	Userz:    "https://userz.staging.rs.infinity6.ai",
}

// DefaultConfig returns an SdkConfig initialized with production endpoint URLs.
func DefaultConfig() SdkConfig {
	return SdkConfig{
		Urls: DefaultUrls,
	}
}

// SandboxConfig returns an SdkConfig initialized with sandbox endpoint URLs.
func SandboxConfig() SdkConfig {
	return SdkConfig{
		Urls: SandboxUrls,
	}
}

// StagingConfig returns an SdkConfig initialized with staging endpoint URLs.
func StagingConfig() SdkConfig {
	return SdkConfig{
		Urls: StagingUrls,
	}
}
