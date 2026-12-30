package client_test

import (
	"context"
	"net/http"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/infinity6-ai/i6sdk/sdkgo/config"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitClientOptions(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		opts         []client.Option
		wantEnv      config.Environment
		wantToken    string
		wantDecUrl   string
		wantTimeout  time.Duration
		hasCustomNet bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		cli, err := client.New(ctx, s.opts...)
		require.NoError(t, err)
		require.NotNil(t, cli)

		require.Equal(t, s.wantEnv, cli.Config().Environment)
		require.Equal(t, s.wantDecUrl, cli.DecsuiteUrl().String())
		tok, _ := cli.Token(ctx)
		require.Equal(t, s.wantToken, tok)
		require.Equal(t, s.wantTimeout, cli.Config().Timeout)
	}

	t.Run("WithToken sets token and static provider", func(t *testing.T) {
		check(t, testScenario{
			opts:        []client.Option{client.WithToken("tok-xyz")},
			wantEnv:     config.EnvProduction,
			wantToken:   "tok-xyz",
			wantDecUrl:  config.ProductionUrls.Decsuite,
			wantTimeout: config.DefaultTimeout,
		})
	})

	t.Run("WithEnvironment staging switches URLs", func(t *testing.T) {
		check(t, testScenario{
			opts:        []client.Option{client.WithEnvironment(config.EnvStaging)},
			wantEnv:     config.EnvStaging,
			wantToken:   "",
			wantDecUrl:  config.StagingUrls.Decsuite,
			wantTimeout: config.DefaultTimeout,
		})
	})

	t.Run("WithSpecConfig applies sdkspecz config presets", func(t *testing.T) {
		spec := sdkspecz.SandboxConfig()
		spec.Token = "sandbox-tok"
		check(t, testScenario{
			opts:        []client.Option{client.WithSpecConfig(spec)},
			wantEnv:     config.EnvProduction,
			wantToken:   "sandbox-tok",
			wantDecUrl:  config.SandboxUrls.Decsuite,
			wantTimeout: config.DefaultTimeout,
		})
	})

	t.Run("WithUrls overrides individual endpoints", func(t *testing.T) {
		check(t, testScenario{
			opts: []client.Option{
				client.WithUrls(config.Urls{
					Decsuite: "https://custom-decsuite.io",
				}),
			},
			wantEnv:     config.EnvProduction,
			wantToken:   "",
			wantDecUrl:  "https://custom-decsuite.io",
			wantTimeout: config.DefaultTimeout,
		})
	})

	t.Run("WithTimeout updates configuration timeout", func(t *testing.T) {
		customTimeout := 45 * time.Second
		check(t, testScenario{
			opts:        []client.Option{client.WithTimeout(customTimeout)},
			wantEnv:     config.EnvProduction,
			wantToken:   "",
			wantDecUrl:  config.ProductionUrls.Decsuite,
			wantTimeout: customTimeout,
		})
	})

	t.Run("WithHttpOptions and WithHttpClient apply transport options", func(t *testing.T) {
		customHttp := &http.Client{}
		cli, err := client.New(ctx,
			client.WithHttpOptions(httpzclient.Options{}),
			client.WithHttpClient(customHttp),
		)
		require.NoError(t, err)
		require.NotNil(t, cli)
	})

	t.Run("WithHttpzClient and WithHttpFilter apply custom client and filters", func(t *testing.T) {
		filterCalls := 0
		customFilter := func(ctx context.Context, req *httpzrequest.Req, next httpzclient.Handler) (*httpzclient.Resp, error) {
			filterCalls++
			return next(ctx, req)
		}
		customHttpz := httpzclient.New(ctx, httpzclient.Options{})
		cli, err := client.New(ctx,
			client.WithHttpzClient(customHttpz),
			client.WithHttpFilter(customFilter),
		)
		require.NoError(t, err)
		require.NotNil(t, cli)
	})
}
