package tokens

import (
	"crypto/ed25519"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"strings"
)

// ParseEd25519PrivateKey parses an Ed25519 private key from various input representations:
// - JSON string containing {"priv_key": ...} or {"private_key": ...}
// - Base64URL string (raw 32-byte seed or 64-byte private key)
// - Standard Base64 string
// - Hex string
func ParseEd25519PrivateKey(keyInput string) (ed25519.PrivateKey, error) {
	keyInput = strings.TrimSpace(keyInput)
	if keyInput == "" {
		return nil, fmt.Errorf("private key cannot be empty")
	}

	// 1. Try JSON unmarshal
	if strings.HasPrefix(keyInput, "{") && strings.HasSuffix(keyInput, "}") {
		var d map[string]any
		if err := json.Unmarshal([]byte(keyInput), &d); err == nil {
			if pk, ok := d["priv_key"].(string); ok && pk != "" {
				keyInput = strings.TrimSpace(pk)
			} else if pk, ok := d["private_key"].(string); ok && pk != "" {
				keyInput = strings.TrimSpace(pk)
			}
		}
	}

	// 2. Try Base64URL decode
	rawBytes, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(keyInput, "="))
	if err != nil || (len(rawBytes) != ed25519.PrivateKeySize && len(rawBytes) != ed25519.SeedSize) {
		// 3. Try standard Base64
		rawBytes, err = base64.StdEncoding.DecodeString(keyInput)
		if err != nil || (len(rawBytes) != ed25519.PrivateKeySize && len(rawBytes) != ed25519.SeedSize) {
			// 4. Try hex
			if hexBytes, hexErr := hex.DecodeString(keyInput); hexErr == nil {
				rawBytes = hexBytes
			} else {
				// 5. Treat as raw bytes
				rawBytes = []byte(keyInput)
			}
		}
	}

	if len(rawBytes) == ed25519.PrivateKeySize {
		return ed25519.PrivateKey(rawBytes), nil
	}
	if len(rawBytes) == ed25519.SeedSize {
		return ed25519.NewKeyFromSeed(rawBytes), nil
	}

	return nil, fmt.Errorf("invalid ed25519 private key length: expected %d (seed) or %d bytes, got %d",
		ed25519.SeedSize, ed25519.PrivateKeySize, len(rawBytes))
}
