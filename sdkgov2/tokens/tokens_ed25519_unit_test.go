package tokens_test

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensEd25519Parsing(t *testing.T) {
	_, priv, err := ed25519.GenerateKey(rand.Reader)
	require.NoError(t, err)

	b64UrlKey := base64.RawURLEncoding.EncodeToString(priv)
	hexKey := hex.EncodeToString(priv)
	jsonKey := `{"priv_key":"` + b64UrlKey + `"}`

	type testScenario struct {
		name    string
		input   string
		wantErr string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		key, err := tokens.ParseEd25519PrivateKey(s.input)
		if s.wantErr != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErr)
			require.Nil(t, key)
			return
		}
		require.NoError(t, err)
		require.Equal(t, priv, key)
	}

	t.Run("Base64URL private key", func(t *testing.T) {
		check(t, testScenario{
			name:  "Base64URL",
			input: b64UrlKey,
		})
	})

	t.Run("Hex private key", func(t *testing.T) {
		check(t, testScenario{
			name:  "Hex",
			input: hexKey,
		})
	})

	t.Run("JSON formatted private key", func(t *testing.T) {
		check(t, testScenario{
			name:  "JSON",
			input: jsonKey,
		})
	})

	t.Run("Empty key string returns error", func(t *testing.T) {
		check(t, testScenario{
			name:    "Empty",
			input:   "",
			wantErr: "private key cannot be empty",
		})
	})

	t.Run("Invalid length key returns error", func(t *testing.T) {
		check(t, testScenario{
			name:    "InvalidLength",
			input:   "dG9vLXNob3J0",
			wantErr: "invalid ed25519 private key length",
		})
	})
}
