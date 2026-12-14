package auth_test

import (
	"crypto/sha256"
	"encoding/base64"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/auth"
	"github.com/stretchr/testify/require"
)

func TestUnitAuthPkceVerifier(t *testing.T) {
	t.Run("Generates RFC 7636 compliant verifier with valid length", func(t *testing.T) {
		verifier, err := auth.GenerateCodeVerifier()
		require.NoError(t, err)
		require.GreaterOrEqual(t, len(verifier), 43)
		require.LessOrEqual(t, len(verifier), 128)
	})
}

func TestUnitAuthPkceChallenge(t *testing.T) {
	type testScenario struct {
		verifier string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		challenge := auth.GenerateCodeChallenge(s.verifier)
		expectedHash := sha256.Sum256([]byte(s.verifier))
		expectedChallenge := base64.RawURLEncoding.EncodeToString(expectedHash[:])
		require.Equal(t, expectedChallenge, challenge)
	}

	t.Run("Generates correct RFC 7636 S256 challenge", func(t *testing.T) {
		check(t, testScenario{
			verifier: "test-verifier-string-with-sufficient-entropy-1234567890",
		})
	})
}
