package config_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/config"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitConfigPresets(t *testing.T) {
	type testScenario struct {
		name        string
		cfg         config.Config
		wantEnv     config.Environment
		wantDecUrl  string
		wantTfUrl   string
		wantUserUrl string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		require.Equal(t, s.wantEnv, s.cfg.Environment)
		require.Equal(t, s.wantDecUrl, s.cfg.Urls.Decsuite)
		require.Equal(t, s.wantTfUrl, s.cfg.Urls.Tfinfer)
		require.Equal(t, s.wantUserUrl, s.cfg.Urls.Userz)
		require.Equal(t, config.DefaultTimeout, s.cfg.Timeout)
		require.NoError(t, s.cfg.Validate())
	}

	t.Run("Default returns production preset", func(t *testing.T) {
		check(t, testScenario{
			name:        "Default",
			cfg:         config.Default(),
			wantEnv:     config.EnvProduction,
			wantDecUrl:  config.ProductionUrls.Decsuite,
			wantTfUrl:   config.ProductionUrls.Tfinfer,
			wantUserUrl: config.ProductionUrls.Userz,
		})
	})

	t.Run("Production preset", func(t *testing.T) {
		check(t, testScenario{
			name:        "Production",
			cfg:         config.Production(),
			wantEnv:     config.EnvProduction,
			wantDecUrl:  "https://decsuite.app.rs.infinity6.ai",
			wantTfUrl:   "https://tfinfer.app.lb.infinity6.ai",
			wantUserUrl: "https://userz.app.rs.infinity6.ai",
		})
	})

	t.Run("Staging preset", func(t *testing.T) {
		check(t, testScenario{
			name:        "Staging",
			cfg:         config.Staging(),
			wantEnv:     config.EnvStaging,
			wantDecUrl:  "https://decsuite.staging.rs.infinity6.ai",
			wantTfUrl:   "https://tfinfer.staging.lb.infinity6.ai",
			wantUserUrl: "https://userz.staging.rs.infinity6.ai",
		})
	})

	t.Run("Sandbox preset", func(t *testing.T) {
		check(t, testScenario{
			name:        "Sandbox",
			cfg:         config.Sandbox(),
			wantEnv:     config.EnvSandbox,
			wantDecUrl:  "https://decsuite.sandbox.rs.infinity6.ai",
			wantTfUrl:   "https://tfinfer.sandbox.lb.infinity6.ai",
			wantUserUrl: "https://userz.sandbox.rs.infinity6.ai",
		})
	})

	t.Run("Local preset", func(t *testing.T) {
		check(t, testScenario{
			name:        "Local",
			cfg:         config.Local(),
			wantEnv:     config.EnvLocal,
			wantDecUrl:  "http://localhost:8080",
			wantTfUrl:   "http://localhost:8081",
			wantUserUrl: "http://localhost:8082",
		})
	})
}

func TestUnitConfigFromEnv(t *testing.T) {
	type testScenario struct {
		envVars     map[string]string
		wantEnv     config.Environment
		wantToken   string
		wantApp     string
		wantDecUrl  string
		wantTfUrl   string
		wantUserUrl string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		for k, v := range s.envVars {
			t.Setenv(k, v)
		}

		cfg := config.FromEnv()
		require.Equal(t, s.wantEnv, cfg.Environment)
		require.Equal(t, s.wantToken, cfg.Token)
		require.Equal(t, s.wantApp, cfg.App)
		require.Equal(t, s.wantDecUrl, cfg.Urls.Decsuite)
		require.Equal(t, s.wantTfUrl, cfg.Urls.Tfinfer)
		require.Equal(t, s.wantUserUrl, cfg.Urls.Userz)
	}

	t.Run("Empty environment defaults to production without credentials", func(t *testing.T) {
		check(t, testScenario{
			envVars:     map[string]string{"I6_ENV": "", "I6_TOKEN": "", "I6_APP": ""},
			wantEnv:     config.EnvProduction,
			wantToken:   "",
			wantApp:     "",
			wantDecUrl:  config.ProductionUrls.Decsuite,
			wantTfUrl:   config.ProductionUrls.Tfinfer,
			wantUserUrl: config.ProductionUrls.Userz,
		})
	})

	t.Run("Environment selects staging with custom token and URLs", func(t *testing.T) {
		check(t, testScenario{
			envVars: map[string]string{
				"I6_ENV":          "staging",
				"I6_TOKEN":        "tok-12345",
				"I6_APP":          "custom-app",
				"I6_DECSUITE_URL": "https://custom-decsuite.local",
				"I6_TFINFER_URL":  "https://custom-tfinfer.local",
				"I6_USERZ_URL":    "https://custom-userz.local",
			},
			wantEnv:     config.EnvStaging,
			wantToken:   "tok-12345",
			wantApp:     "custom-app",
			wantDecUrl:  "https://custom-decsuite.local",
			wantTfUrl:   "https://custom-tfinfer.local",
			wantUserUrl: "https://custom-userz.local",
		})
	})

	t.Run("SDK-prefixed env vars fallback", func(t *testing.T) {
		os.Unsetenv("I6_ENV")
		os.Unsetenv("I6_TOKEN")
		check(t, testScenario{
			envVars: map[string]string{
				"I6_SDK_ENV":   "sandbox",
				"I6_SDK_TOKEN": "sdk-tok-999",
			},
			wantEnv:     config.EnvSandbox,
			wantToken:   "sdk-tok-999",
			wantApp:     "",
			wantDecUrl:  config.SandboxUrls.Decsuite,
			wantTfUrl:   config.SandboxUrls.Tfinfer,
			wantUserUrl: config.SandboxUrls.Userz,
		})
	})
}

func TestUnitConfigSpecConversion(t *testing.T) {
	type testScenario struct {
		spec sdkspecz.SdkConfig
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cfg := config.FromSpec(s.spec)
		require.Equal(t, s.spec.Token, cfg.Token)
		require.Equal(t, s.spec.App, cfg.App)
		require.Equal(t, s.spec.Urls.Decsuite, cfg.Urls.Decsuite)
		require.Equal(t, s.spec.Urls.Tfinfer, cfg.Urls.Tfinfer)
		require.Equal(t, s.spec.Urls.Userz, cfg.Urls.Userz)

		convertedBack := cfg.ToSpec()
		require.Equal(t, s.spec.Token, convertedBack.Token)
		require.Equal(t, s.spec.App, convertedBack.App)
		require.Equal(t, s.spec.Urls.Decsuite, convertedBack.Urls.Decsuite)
		require.Equal(t, s.spec.Urls.Tfinfer, convertedBack.Urls.Tfinfer)
		require.Equal(t, s.spec.Urls.Userz, convertedBack.Urls.Userz)
	}

	t.Run("Converts DefaultConfig roundtrip", func(t *testing.T) {
		check(t, testScenario{
			spec: sdkspecz.DefaultConfig(),
		})
	})

	t.Run("Converts custom spec roundtrip", func(t *testing.T) {
		check(t, testScenario{
			spec: sdkspecz.SdkConfig{
				Token: "my-token",
				App:   "my-app",
				Urls: sdkspecz.UrlConfig{
					Decsuite: "https://decsuite.example.com",
					Tfinfer:  "https://tfinfer.example.com",
					Userz:    "https://userz.example.com",
				},
			},
		})
	})
}

func TestUnitConfigValidate(t *testing.T) {
	type testScenario struct {
		cfg    config.Config
		errMsg string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		err := s.cfg.Validate()
		if s.errMsg != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.errMsg)
			return
		}
		require.NoError(t, err)
	}

	t.Run("Valid configuration succeeds", func(t *testing.T) {
		check(t, testScenario{
			cfg: config.Production(),
		})
	})

	t.Run("Empty Decsuite URL fails validation", func(t *testing.T) {
		cfg := config.Production()
		cfg.Urls.Decsuite = ""
		check(t, testScenario{
			cfg:    cfg,
			errMsg: "decsuite url cannot be empty",
		})
	})

	t.Run("Malformed Decsuite URL fails validation", func(t *testing.T) {
		cfg := config.Production()
		cfg.Urls.Decsuite = "://invalid-url"
		check(t, testScenario{
			cfg:    cfg,
			errMsg: "invalid decsuite url",
		})
	})

	t.Run("Empty Tfinfer URL fails validation", func(t *testing.T) {
		cfg := config.Production()
		cfg.Urls.Tfinfer = ""
		check(t, testScenario{
			cfg:    cfg,
			errMsg: "tfinfer url cannot be empty",
		})
	})

	t.Run("Empty Userz URL fails validation", func(t *testing.T) {
		cfg := config.Production()
		cfg.Urls.Userz = ""
		check(t, testScenario{
			cfg:    cfg,
			errMsg: "userz url cannot be empty",
		})
	})
}
