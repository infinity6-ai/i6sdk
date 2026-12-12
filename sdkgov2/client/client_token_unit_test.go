package client_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/client"
	"github.com/stretchr/testify/require"
)

func TestUnitClientTokenProviders(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		provider  client.TokenProvider
		wantToken string
		wantErr   string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tok, err := s.provider.Token(ctx)
		if s.wantErr != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErr)
			return
		}
		require.NoError(t, err)
		require.Equal(t, s.wantToken, tok)
	}

	t.Run("StaticToken returns exact token string", func(t *testing.T) {
		check(t, testScenario{
			provider:  client.StaticToken("static-token-123"),
			wantToken: "static-token-123",
		})
	})

	t.Run("TokenFunc invokes closure to obtain token", func(t *testing.T) {
		check(t, testScenario{
			provider: client.TokenFunc(func(_ context.Context) (string, error) {
				return "func-token-456", nil
			}),
			wantToken: "func-token-456",
		})
	})
}
