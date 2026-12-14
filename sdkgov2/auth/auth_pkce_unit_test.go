package auth_test

import (
	"crypto/sha256"
	"encoding/base64"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/auth"
	"github.com/stretchr/testify/require"
)

func TestUnitAuthPkceVerifier(t *testing.T) {
	type testScenario struct {
		requestedLen int
		minExpected  int
		maxExpected  int
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		verifier, err := auth.GenerateCodeVerifierLength(s.requestedLen)
		require.NoError(t, err)
		require.GreaterOrEqual(t, len(verifier), s.minExpected)
		require.LessOrEqual(t, len(verifier), s.maxExpected)
	}

	t.Run("Default length verifier", func(t *testing.T) {
		check(t, testScenario{
			requestedLen: 0,
			minExpected:  43,
			maxExpected:  128,
		})
	})

	t.Run("Length clamped to minimum 43", func(t *testing.T) {
		check(t, testScenario{
			requestedLen: 10,
			minExpected:  43,
			maxExpected:  43,
		})
	})

	t.Run("Length clamped to maximum 128", func(t *testing.T) {
		check(t, testScenario{
			requestedLen: 200,
			minExpected:  128,
			maxExpected:  128,
		})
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
