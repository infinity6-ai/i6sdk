package config

import (
	"fmt"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Environment denotes the deployment target for Infinity6 services.
type Environment string

const (
	EnvProduction Environment = "production"
	EnvStaging    Environment = "staging"
	EnvSandbox    Environment = "sandbox"
	EnvLocal      Environment = "local"
)

// DefaultTimeout is the default HTTP request timeout duration.
const DefaultTimeout = 30 * time.Second

// Urls specifies the base endpoint URLs for Infinity6 backend services.
type Urls struct {
	Decsuite string `json:"decsuite,omitempty"`
	Tfinfer  string `json:"tfinfer,omitempty"`
	Userz    string `json:"userz,omitempty"`
}

// Preset URLs for different target environments.
var (
	ProductionUrls = Urls{
		Decsuite: "https://decsuite.app.rs.infinity6.ai",
		Tfinfer:  "https://tfinfer.app.lb.infinity6.ai",
		Userz:    "https://userz.app.rs.infinity6.ai",
	}

	StagingUrls = Urls{
		Decsuite: "https://decsuite.staging.rs.infinity6.ai",
		Tfinfer:  "https://tfinfer.staging.lb.infinity6.ai",
		Userz:    "https://userz.staging.rs.infinity6.ai",
	}

	SandboxUrls = Urls{
		Decsuite: "https://decsuite.sandbox.rs.infinity6.ai",
		Tfinfer:  "https://tfinfer.sandbox.lb.infinity6.ai",
		Userz:    "https://userz.sandbox.rs.infinity6.ai",
	}

	LocalUrls = Urls{
		Decsuite: "http://localhost:8080",
		Tfinfer:  "http://localhost:8081",
		Userz:    "http://localhost:8082",
	}
)

// Config holds runtime configuration options for the Infinity6 Go SDK client.
type Config struct {
	Token       string        `json:"token,omitempty"`
	App         string        `json:"app,omitempty"`
	Environment Environment   `json:"environment,omitempty"`
	Urls        Urls          `json:"urls,omitempty"`
	CacheUrl    string        `json:"cache_url,omitempty"`
	Timeout     time.Duration `json:"timeout,omitempty"`
}

// Default returns a Config initialized with production settings and default timeout.
func Default() Config {
	return Production()
}

// Production returns a Config targeting the production environment.
func Production() Config {
	return Config{
		Environment: EnvProduction,
		Urls:        ProductionUrls,
		Timeout:     DefaultTimeout,
	}
}

// Staging returns a Config targeting the staging environment.
func Staging() Config {
	return Config{
		Environment: EnvStaging,
		Urls:        StagingUrls,
		Timeout:     DefaultTimeout,
	}
}

// Sandbox returns a Config targeting the sandbox environment.
func Sandbox() Config {
	return Config{
		Environment: EnvSandbox,
		Urls:        SandboxUrls,
		Timeout:     DefaultTimeout,
	}
}

// Local returns a Config targeting local mock or development servers.
func Local() Config {
	return Config{
		Environment: EnvLocal,
		Urls:        LocalUrls,
		Timeout:     DefaultTimeout,
	}
}

// FromEnv creates a Config initialized from environment variables with fallback to production presets.
func FromEnv() Config {
	envName := getEnv("I6_ENV", "I6_SDK_ENV")
	var cfg Config

	switch strings.ToLower(envName) {
	case string(EnvStaging):
		cfg = Staging()
	case string(EnvSandbox):
		cfg = Sandbox()
	case string(EnvLocal):
		cfg = Local()
	default:
		cfg = Production()
	}

	if tok := getEnv("I6_TOKEN", "I6_SDK_TOKEN"); tok != "" {
		cfg.Token = tok
	}
	if app := getEnv("I6_APP", "I6_SDK_APP"); app != "" {
		cfg.App = app
	}
	if dec := getEnv("I6_DECSUITE_URL", "I6_SDK_DECSUITE_URL"); dec != "" {
		cfg.Urls.Decsuite = dec
	}
	if tf := getEnv("I6_TFINFER_URL", "I6_SDK_TFINFER_URL"); tf != "" {
		cfg.Urls.Tfinfer = tf
	}
	if usr := getEnv("I6_USERZ_URL", "I6_SDK_USERZ_URL"); usr != "" {
		cfg.Urls.Userz = usr
	}

	return cfg
}

// FromSpec converts an sdkspecz.SdkConfig to a Config instance.
func FromSpec(spec sdkspecz.SdkConfig) Config {
	cfg := Default()
	if spec.Token != "" {
		cfg.Token = spec.Token
	}
	if spec.App != "" {
		cfg.App = spec.App
	}

	if spec.Urls.Decsuite != "" {
		cfg.Urls.Decsuite = spec.Urls.Decsuite
	}
	if spec.Urls.Tfinfer != "" {
		cfg.Urls.Tfinfer = spec.Urls.Tfinfer
	}
	if spec.Urls.Userz != "" {
		cfg.Urls.Userz = spec.Urls.Userz
	}
	if spec.CacheUrl != "" {
		cfg.CacheUrl = spec.CacheUrl
	}

	return cfg
}

// ToSpec converts the Config to an sdkspecz.SdkConfig.
func (c Config) ToSpec() sdkspecz.SdkConfig {
	return sdkspecz.SdkConfig{
		Token:    c.Token,
		App:      c.App,
		CacheUrl: c.CacheUrl,
		Urls: sdkspecz.UrlConfig{
			Decsuite: c.Urls.Decsuite,
			Tfinfer:  c.Urls.Tfinfer,
			Userz:    c.Urls.Userz,
		},
	}
}

// Validate checks that all required endpoint URLs are non-empty and well-formed.
func (c Config) Validate() error {
	if c.Urls.Decsuite == "" {
		return fmt.Errorf("decsuite url cannot be empty")
	}
	if _, err := url.ParseRequestURI(c.Urls.Decsuite); err != nil {
		return fmt.Errorf("invalid decsuite url %q: %w", c.Urls.Decsuite, err)
	}

	if c.Urls.Tfinfer == "" {
		return fmt.Errorf("tfinfer url cannot be empty")
	}
	if _, err := url.ParseRequestURI(c.Urls.Tfinfer); err != nil {
		return fmt.Errorf("invalid tfinfer url %q: %w", c.Urls.Tfinfer, err)
	}

	if c.Urls.Userz == "" {
		return fmt.Errorf("userz url cannot be empty")
	}
	if _, err := url.ParseRequestURI(c.Urls.Userz); err != nil {
		return fmt.Errorf("invalid userz url %q: %w", c.Urls.Userz, err)
	}

	return nil
}

func getEnv(keys ...string) string {
	for _, key := range keys {
		if val := os.Getenv(key); val != "" {
			return val
		}
	}
	return ""
}
