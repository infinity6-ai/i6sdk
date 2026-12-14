package cliconfig

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strings"

	"github.com/infinity6-ai/gox/commonz/configz"
	"github.com/infinity6-ai/gox/commonz/httpexecz"
	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	legacyclient "github.com/infinity6-ai/i6sdk/sdkgo/client"
	legacydash "github.com/infinity6-ai/i6sdk/sdkgo/dash"
	legacyinfer "github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkgov2/client"
	"github.com/infinity6-ai/i6sdk/sdkgov2/dash"
	"github.com/infinity6-ai/i6sdk/sdkgov2/infer"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	_ "modernc.org/sqlite"
)

const (
	// DefaultProfile is the fallback profile name if none is explicitly specified.
	DefaultProfile = "main"

	// BoxProd selects the production service endpoints.
	BoxProd = "prod"

	// BoxStaging selects the staging service endpoints.
	BoxStaging = "staging"

	// BoxSandbox selects the sandbox service endpoints.
	BoxSandbox = "sandbox"
)

var (
	// PropConfigDir overrides the base configuration directory ($HOME/.config/i6).
	PropConfigDir = configz.Create("I6_CLI_CONFIG_DIR", "")

	// PropConfigProfile sets the active profile via environment property.
	PropConfigProfile = configz.Create("I6_CLI_CONFIG_PROFILE", DefaultProfile)

	// PropConfigJSON provides an inline JSON configuration for zero-disk CI/CD execution.
	PropConfigJSON = configz.Create("I6_CLI_CONFIG_JSON", "")

	// PropHttpTraceDir specifies a directory where runnable curl scripts reproducing HTTP requests are written.
	PropHttpTraceDir = configz.Create("I6_CLI_HTTP_TRACE_DIR", "")

	// PropHttpExec overrides the executable binary for HTTP transactions (defaults to curl).
	PropHttpExec = configz.Create("I6_CLI_HTTP_EXEC", "")
)

type contextKeyConfigDir struct{}
type contextKeyConfigJSON struct{}

// WithConfigDir attaches a base configuration directory override to the context.
// Enables fully parallel, isolated test execution with t.Parallel() and t.TempDir().
func WithConfigDir(ctx context.Context, dir string) context.Context {
	return context.WithValue(ctx, contextKeyConfigDir{}, dir)
}

// WithConfigJSON attaches an inline JSON configuration override to the context.
func WithConfigJSON(ctx context.Context, inline string) context.Context {
	return context.WithValue(ctx, contextKeyConfigJSON{}, inline)
}

func getCtx(ctx ...context.Context) context.Context {
	if len(ctx) > 0 && ctx[0] != nil {
		return ctx[0]
	}
	return context.Background()
}

// Config represents the persisted profile configuration (config.json).
type Config struct {
	DefaultDataset string `json:"default_dataset,omitempty"`
	UserzUrl       string `json:"userz_url,omitempty"`
	DecsuiteUrl    string `json:"decsuite_url,omitempty"`
	TfinferUrl     string `json:"tfinfer_url,omitempty"`
}

// ProfileSummary describes the metadata of an existing CLI profile.
type ProfileSummary struct {
	Name           string `json:"name"`
	Path           string `json:"path"`
	DefaultDataset string `json:"default_dataset,omitempty"`
	UserzUrl       string `json:"userz_url,omitempty"`
	HasConfig      bool   `json:"has_config"`
	HasTokens      bool   `json:"has_tokens"`
}

// ListProfiles scans the configuration base directory and returns summaries of all discovered profiles.
func ListProfiles(ctx ...context.Context) ([]ProfileSummary, error) {
	c := getCtx(ctx...)

	baseDir, err := ResolveBaseConfigDir(c)
	if err != nil {
		return nil, err
	}

	entries, err := os.ReadDir(baseDir)
	if err != nil && !os.IsNotExist(err) {
		return nil, fmt.Errorf("failed to read config directory %q: %w", baseDir, err)
	}

	var result []ProfileSummary
	for _, entry := range entries {
		if !entry.IsDir() || strings.HasPrefix(entry.Name(), ".") {
			continue
		}
		pName := entry.Name()
		pDir := filepath.Join(baseDir, pName)
		cfgPath := filepath.Join(pDir, "config.json")
		tokensPath := filepath.Join(pDir, "tokens.db")

		summary := ProfileSummary{
			Name: pName,
			Path: pDir,
		}

		if _, err := os.Stat(cfgPath); err == nil {
			summary.HasConfig = true
			if cfg, err := ResolveConfig(pName, c); err == nil && cfg != nil {
				summary.DefaultDataset = cfg.DefaultDataset
				urls := ResolveUrls(cfg)
				summary.UserzUrl = urls.Userz
			}
		} else {
			urls := ResolveUrls(nil)
			summary.UserzUrl = urls.Userz
		}

		if _, err := os.Stat(tokensPath); err == nil {
			summary.HasTokens = true
		}

		result = append(result, summary)
	}

	slices.SortFunc(result, func(a, b ProfileSummary) int {
		return strings.Compare(a.Name, b.Name)
	})

	return result, nil
}

// BoxPresetUrls maps a box preset name ("prod", "staging", "sandbox") to its corresponding concrete UrlConfig.
func BoxPresetUrls(box string) (sdkspecz.UrlConfig, error) {
	switch strings.ToLower(strings.TrimSpace(box)) {
	case "", BoxProd:
		return sdkspecz.DefaultUrls, nil
	case BoxStaging:
		return sdkspecz.StagingUrls, nil
	case BoxSandbox:
		return sdkspecz.SandboxUrls, nil
	default:
		return sdkspecz.UrlConfig{}, exitcode.New(
			exitcode.Usage,
			fmt.Sprintf("invalid box environment %q: expected prod, staging, or sandbox", box),
		)
	}
}

// ResolveProfile determines the active profile name using flag, configz property, and default precedence.
func ResolveProfile(flagVal string, ctx ...context.Context) string {
	if trimmed := strings.TrimSpace(flagVal); trimmed != "" {
		return trimmed
	}
	c := getCtx(ctx...)
	if propVal, err := PropConfigProfile.Get(c); err == nil {
		if trimmed := strings.TrimSpace(propVal); trimmed != "" {
			return trimmed
		}
	}
	return DefaultProfile
}

// ResolveBaseConfigDir returns the root CLI configuration directory ($HOME/.config/i6 or PropConfigDir).
func ResolveBaseConfigDir(ctx ...context.Context) (string, error) {
	c := getCtx(ctx...)
	if override, ok := c.Value(contextKeyConfigDir{}).(string); ok && strings.TrimSpace(override) != "" {
		return filepath.Abs(override)
	}

	if propDir, err := PropConfigDir.Get(c); err == nil {
		if trimmed := strings.TrimSpace(propDir); trimmed != "" {
			absDir, err := filepath.Abs(trimmed)
			if err != nil {
				return "", fmt.Errorf("failed to resolve absolute config dir from %s=%q: %w", PropConfigDir, trimmed, err)
			}
			return absDir, nil
		}
	}

	homeDir, err := os.UserHomeDir()
	if err != nil {
		homeDir = os.TempDir()
	}
	return filepath.Join(homeDir, ".config", "i6"), nil
}

// ResolveProfileDir returns the directory path for the given profile ($BASE_DIR/<profile>).
func ResolveProfileDir(profile string, ctx ...context.Context) (string, error) {
	baseDir, err := ResolveBaseConfigDir(ctx...)
	if err != nil {
		return "", err
	}
	p := strings.TrimSpace(profile)
	if p == "" {
		p = DefaultProfile
	}
	return filepath.Join(baseDir, p), nil
}

// EnsureProfileDir guarantees the profile directory and cache directory exist with 0700 permissions.
func EnsureProfileDir(profile string, ctx ...context.Context) (string, error) {
	pDir, err := ResolveProfileDir(profile, ctx...)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(pDir, 0700); err != nil {
		return "", fmt.Errorf("failed to create profile directory %q: %w", pDir, err)
	}
	cacheDir := filepath.Join(pDir, "cache")
	if err := os.MkdirAll(cacheDir, 0700); err != nil {
		return "", fmt.Errorf("failed to create profile cache directory %q: %w", cacheDir, err)
	}
	return pDir, nil
}

// ResolveTokensSqliteUrl constructs the profile-isolated SQLite URL (file://$BASE_DIR/<profile>/tokens.db).
func ResolveTokensSqliteUrl(profile string, ctx ...context.Context) (*urlz.Url, error) {
	pDir, err := ResolveProfileDir(profile, ctx...)
	if err != nil {
		return nil, err
	}
	dbPath := filepath.Join(pDir, "tokens.db")
	cleanPath := filepath.ToSlash(dbPath)
	if !strings.HasPrefix(cleanPath, "/") {
		cleanPath = "/" + cleanPath
	}
	u, err := urlz.Parse("file://" + cleanPath)
	if err != nil {
		return nil, fmt.Errorf("failed to parse profile tokens sqlite url: %w", err)
	}
	return u, nil
}

// ResolveTokenStore returns an in-memory Store if PropConfigJSON is present, or a persistent SQLite Store.
func ResolveTokenStore(profile string, ctx ...context.Context) (tokens.Store, error) {
	c := getCtx(ctx...)
	if inline, ok := c.Value(contextKeyConfigJSON{}).(string); ok && strings.TrimSpace(inline) != "" {
		return tokens.NewMemoryStore(), nil
	}
	if inline, err := PropConfigJSON.Get(c); err == nil && strings.TrimSpace(inline) != "" {
		return tokens.NewMemoryStore(), nil
	}
	targetUrl, err := ResolveTokensSqliteUrl(profile, ctx...)
	if err != nil {
		return nil, err
	}
	store, err := tokens.NewSqliteStore(targetUrl)
	if err != nil {
		return nil, fmt.Errorf("failed to initialize sqlite token store for profile %q: %w", profile, err)
	}
	return store, nil
}

// ResolveCacheDir returns the profile-scoped local cache directory.
func ResolveCacheDir(profile string, ctx ...context.Context) (string, error) {
	pDir, err := ResolveProfileDir(profile, ctx...)
	if err != nil {
		return "", err
	}
	return filepath.Join(pDir, "cache"), nil
}

// ResolveConfig loads the profile's Config, checking inline JSON, file, and defaults.
func ResolveConfig(profile string, ctx ...context.Context) (*Config, error) {
	c := getCtx(ctx...)
	// 1. Check context inline JSON override first
	if inline, ok := c.Value(contextKeyConfigJSON{}).(string); ok && strings.TrimSpace(inline) != "" {
		var cfg Config
		if err := json.Unmarshal([]byte(inline), &cfg); err != nil {
			return nil, exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to parse inline JSON: %w", err))
		}
		return &cfg, nil
	}

	// 2. Check property inline JSON override (zero-disk execution)
	if inline, err := PropConfigJSON.Get(c); err == nil && strings.TrimSpace(inline) != "" {
		var cfg Config
		if err := json.Unmarshal([]byte(inline), &cfg); err != nil {
			return nil, exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to parse %s JSON: %w", PropConfigJSON, err))
		}
		return &cfg, nil
	}

	// 2. Read config.json from profile directory
	pDir, err := ResolveProfileDir(profile, ctx...)
	if err != nil {
		return nil, err
	}
	configPath := filepath.Join(pDir, "config.json")
	data, err := os.ReadFile(configPath)
	if err != nil {
		if os.IsNotExist(err) {
			return &Config{}, nil
		}
		return nil, fmt.Errorf("failed to read profile config %q: %w", configPath, err)
	}

	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return nil, fmt.Errorf("failed to parse profile config %q: %w", configPath, err)
	}
	return &cfg, nil
}

// SaveConfig writes the Config to the profile's config.json with 0600 permissions.
func SaveConfig(profile string, cfg *Config, ctx ...context.Context) error {
	if cfg == nil {
		return fmt.Errorf("config cannot be nil")
	}
	pDir, err := EnsureProfileDir(profile, ctx...)
	if err != nil {
		return err
	}
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal config: %w", err)
	}
	configPath := filepath.Join(pDir, "config.json")
	if err := os.WriteFile(configPath, data, 0600); err != nil {
		return fmt.Errorf("failed to write config to %q: %w", configPath, err)
	}
	return nil
}

// DeleteProfile removes the entire directory structure for the specified profile.
// If profile is DefaultProfile ("main") and force is false, an error is returned.
func DeleteProfile(profile string, force bool, ctx ...context.Context) error {
	p := strings.TrimSpace(profile)
	if p == "" {
		p = DefaultProfile
	}
	if p == DefaultProfile && !force {
		return exitcode.New(
			exitcode.Usage,
			fmt.Sprintf("cannot delete default profile %q without -f/--force", p),
		)
	}

	baseDir, err := ResolveBaseConfigDir(ctx...)
	if err != nil {
		return fmt.Errorf("failed to resolve base config directory: %w", err)
	}
	pDir, err := ResolveProfileDir(p, ctx...)
	if err != nil {
		return fmt.Errorf("failed to resolve profile directory: %w", err)
	}
	rel, err := filepath.Rel(baseDir, pDir)
	if err != nil || strings.HasPrefix(rel, "..") || rel == "." {
		return exitcode.New(
			exitcode.Usage,
			fmt.Sprintf("invalid profile name %q", p),
		)
	}

	if _, err := os.Stat(pDir); os.IsNotExist(err) {
		return exitcode.New(
			exitcode.Usage,
			fmt.Sprintf("profile %q does not exist at %q", p, pDir),
		)
	}

	if err := os.RemoveAll(pDir); err != nil {
		return fmt.Errorf("failed to delete profile directory %q: %w", pDir, err)
	}
	return nil
}

// UnsetConfigKey clears a configuration setting in config.json.
// Supported keys: box, default_dataset (dataset), userz_url (userz), decsuite_url (decsuite), tfinfer_url (tfinfer).
func UnsetConfigKey(profile string, key string, ctx ...context.Context) error {
	c := getCtx(ctx...)
	k := strings.ToLower(strings.TrimSpace(key))
	cfg, err := ResolveConfig(profile, c)
	if err != nil {
		return fmt.Errorf("failed to load configuration for profile %q: %w", profile, err)
	}

	switch k {
	case "box":
		cfg.UserzUrl = ""
		cfg.DecsuiteUrl = ""
		cfg.TfinferUrl = ""
	case "default_dataset", "dataset":
		cfg.DefaultDataset = ""
	case "userz_url", "userz":
		cfg.UserzUrl = ""
	case "decsuite_url", "decsuite":
		cfg.DecsuiteUrl = ""
	case "tfinfer_url", "tfinfer":
		cfg.TfinferUrl = ""
	default:
		return exitcode.New(
			exitcode.Usage,
			fmt.Sprintf("unknown configuration key %q: expected box, default_dataset, userz_url, decsuite_url, or tfinfer_url", key),
		)
	}

	if err := SaveConfig(profile, cfg, c); err != nil {
		return fmt.Errorf("failed to save configuration: %w", err)
	}
	return nil
}

// ResolveUrls resolves the service UrlConfig, applying profile custom URLs over defaults.
func ResolveUrls(cfg *Config) sdkspecz.UrlConfig {
	urls := sdkspecz.DefaultUrls
	if cfg != nil {
		if u := strings.TrimSpace(cfg.UserzUrl); u != "" {
			urls.Userz = u
		}
		if u := strings.TrimSpace(cfg.DecsuiteUrl); u != "" {
			urls.Decsuite = u
		}
		if u := strings.TrimSpace(cfg.TfinferUrl); u != "" {
			urls.Tfinfer = u
		}
	}
	return urls
}

// ResolveDataset resolves the active dataset using flag and config.json precedence.
// If unresolved, returns an ExitError with exit code 2 and actionable instructions.
func ResolveDataset(flagVal string, cfg *Config, ctx ...context.Context) (string, error) {
	if trimmed := strings.TrimSpace(flagVal); trimmed != "" {
		return trimmed, nil
	}
	if cfg != nil && strings.TrimSpace(cfg.DefaultDataset) != "" {
		return strings.TrimSpace(cfg.DefaultDataset), nil
	}
	return "", exitcode.New(
		exitcode.Usage,
		"dataset required. Provide --dataset <name> or configure default via 'i6 config init --dataset <name>'",
	)
}

// NewClient initializes an *client.Client configured for the specified profile.
func NewClient(profile string, ctx ...context.Context) (*client.Client, error) {
	c := getCtx(ctx...)
	p := ResolveProfile(profile, c)

	cfg, err := ResolveConfig(p, c)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve profile config: %w", err)
	}

	store, err := ResolveTokenStore(p, c)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve profile token store: %w", err)
	}

	cacheDir, err := ResolveCacheDir(p, c)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve profile cache dir: %w", err)
	}

	urls := ResolveUrls(cfg)

	sdkCfg := sdkspecz.SdkConfig{
		Urls:     urls,
		CacheUrl: "file://" + filepath.Clean(cacheDir),
	}

	clientOpts := []client.Option{
		client.WithSpecConfig(sdkCfg),
	}
	if store != nil {
		clientOpts = append(clientOpts, client.WithTokenStore(store))
	}

	if legacyCli, err := NewLegacyClient(profile, c); err == nil {
		clientOpts = append(clientOpts,
			client.WithDashDBProvider(dash.DBProviderFunc(func(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
				opts := legacydash.QueryOptions{
					Dataset:    dataset,
					Table:      table,
					Partitions: partitions,
				}
				sqliteUrl, err := legacyCli.Dash().ResolveSqliteUrl(ctx, opts)
				if err != nil {
					return nil, err
				}
				pkey := legacydash.PartitionsKey(partitions)
				cacheName := fmt.Sprintf("%s-%s-%s-sqlite", dataset, table, pkey)
				sqlitePath, err := legacyCli.Dash().Downloader().Update(ctx, cacheName, sqliteUrl, 300.0)
				if err != nil {
					return nil, err
				}
				return sql.Open("sqlite", sqlitePath)
			})),
			client.WithInferDBProvider(infer.DBProviderFunc(func(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error) {
				opts := legacyinfer.QueryOptions{
					Dataset:    dataset,
					ModelName:  modelId,
					Partitions: partitions,
				}
				sqliteUrl, err := legacyCli.Infer().ResolveSqliteUrl(ctx, opts)
				if err != nil {
					return nil, err
				}
				pkey := legacydash.PartitionsKey(partitions)
				cacheName := fmt.Sprintf("%s-%s-%s-sqlite", dataset, modelId, pkey)
				sqlitePath, err := legacyCli.Infer().Downloader().Update(ctx, cacheName, sqliteUrl, 300.0)
				if err != nil {
					return nil, err
				}
				return sql.Open("sqlite", sqlitePath)
			})),
		)
	}

	// Support external HTTP execution and request dumps via httpexecz
	dumpDir := os.Getenv("I6_CLI_HTTP_TRACE_DIR")
	if prop, err := PropHttpTraceDir.Get(c); err == nil && prop != "" {
		dumpDir = prop
	}
	execCmd := os.Getenv("I6_CLI_HTTP_EXEC")
	if prop, err := PropHttpExec.Get(c); err == nil && prop != "" {
		execCmd = prop
	}

	dumpDir = strings.TrimSpace(dumpDir)
	execCmd = strings.TrimSpace(execCmd)

	if dumpDir != "" || execCmd != "" {
		execOpts := httpexecz.Options{
			Command:   execCmd,
			OutScript: dumpDir,
		}
		clientOpts = append(clientOpts, client.WithHttpOptions(httpzclient.Options{
			GetClient: func(ctx context.Context) *http.Client {
				return httpexecz.NewClient(execOpts)
			},
		}))
	}

	cli, err := client.New(c, clientOpts...)
	if err != nil {
		return nil, fmt.Errorf("failed to initialize i6 client: %w", err)
	}
	return cli, nil
}

// NewLegacyClient initializes a legacy *legacyclient.Sdk configured for the specified profile.
// Deprecated: Migrating to NewClient (*client.Client from sdkgov2).
func NewLegacyClient(profile string, ctx ...context.Context) (*legacyclient.Sdk, error) {
	c := getCtx(ctx...)
	p := ResolveProfile(profile, c)

	cfg, err := ResolveConfig(p, c)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve profile config: %w", err)
	}

	store, err := ResolveTokenStore(p, c)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve profile token store: %w", err)
	}

	cacheDir, err := ResolveCacheDir(p, c)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve profile cache dir: %w", err)
	}

	urls := ResolveUrls(cfg)

	sdkCfg := sdkspecz.SdkConfig{
		Urls:     urls,
		CacheUrl: "file://" + filepath.Clean(cacheDir),
	}

	var clientOpts []legacyclient.Option
	if store != nil {
		clientOpts = append(clientOpts, legacyclient.WithTokenStore(store))
	}

	dumpDir := os.Getenv("I6_CLI_HTTP_TRACE_DIR")
	if prop, err := PropHttpTraceDir.Get(c); err == nil && prop != "" {
		dumpDir = prop
	}
	execCmd := os.Getenv("I6_CLI_HTTP_EXEC")
	if prop, err := PropHttpExec.Get(c); err == nil && prop != "" {
		execCmd = prop
	}

	dumpDir = strings.TrimSpace(dumpDir)
	execCmd = strings.TrimSpace(execCmd)

	if dumpDir != "" || execCmd != "" {
		execOpts := httpexecz.Options{
			Command:   execCmd,
			OutScript: dumpDir,
		}
		clientOpts = append(clientOpts, legacyclient.WithHttpOptions(httpzclient.Options{
			GetClient: func(ctx context.Context) *http.Client {
				return httpexecz.NewClient(execOpts)
			},
		}))
	}

	cli, err := legacyclient.New(c, sdkCfg, clientOpts...)
	if err != nil {
		return nil, fmt.Errorf("failed to initialize legacy i6 client: %w", err)
	}
	return cli, nil
}
