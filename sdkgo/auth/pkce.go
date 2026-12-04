package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"fmt"
)

// GenerateCodeVerifier generates an RFC 7636 compliant PKCE code verifier string.
func GenerateCodeVerifier(length ...int) (string, error) {
	n := 64
	if len(length) > 0 && length[0] > 0 {
		n = length[0]
	}
	if n < 43 {
		n = 43
	}
	if n > 128 {
		n = 128
	}

	bytes := make([]byte, n)
	if _, err := rand.Read(bytes); err != nil {
		return "", fmt.Errorf("failed to generate random bytes for code verifier: %w", err)
	}
	encoded := base64.RawURLEncoding.EncodeToString(bytes)
	if len(encoded) > n {
		encoded = encoded[:n]
	}
	return encoded, nil
}

// GenerateCodeChallenge generates an RFC 7636 S256 code challenge from a verifier.
func GenerateCodeChallenge(verifier string) string {
	sum := sha256.Sum256([]byte(verifier))
	return base64.RawURLEncoding.EncodeToString(sum[:])
}
