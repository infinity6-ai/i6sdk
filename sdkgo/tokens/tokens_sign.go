package tokens

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"fmt"
	"io"
	"net/url"
	"strings"
	"time"

	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/reqsign"
)

// SignOptions provides optional customization when signing requests or URLs.
type SignOptions struct {
	// Dataset overrides dataset identifier auto-extraction from the path.
	Dataset string
	// TTL configures the lifetime of the signature envelope (defaults to 5 minutes, max 5 minutes).
	TTL time.Duration
	// Nonce overrides the default anti-replay nonce.
	// Defaults to 16 zero bytes (time-windowed) for SignURL, or random 16 bytes for SignRequest.
	Nonce *[16]byte
	// UnsignedBody specifies whether to skip body hash enforcement.
	// Defaults to true for SignURL and false for SignRequest.
	UnsignedBody *bool
}

// extractDatasetFromURLPath extracts the dataset identifier from an API path when part 2 is "dataset" (e.g. /api/{group}/dataset/{dataset}/...).
func extractDatasetFromURLPath(rawPath string) string {
	rawPath = strings.TrimSpace(rawPath)
	if rawPath == "" {
		return ""
	}
	p, err := pathz.Parse(rawPath)
	if err != nil {
		return ""
	}
	if p.PartsLen() >= 4 && p.Part(0) == "api" && p.Part(2) == "dataset" {
		return strings.TrimSpace(p.Part(3))
	}
	return ""
}

// resolveSigningCredentials resolves the active dataset access token and Ed25519 private key.
func (m *Manager) resolveSigningCredentials(ctx context.Context, dataset string) (string, []byte, error) {
	if strings.TrimSpace(dataset) == "" {
		return "", nil, fmt.Errorf("tokens: dataset identifier is required for request signing")
	}

	accessToken, err := m.GetValidDatasetAccessToken(ctx, dataset)
	if err != nil {
		return "", nil, fmt.Errorf("tokens: failed to resolve dataset access token for %q: %w", dataset, err)
	}
	if strings.TrimSpace(accessToken) == "" {
		return "", nil, fmt.Errorf("tokens: no valid dataset access token found for %q", dataset)
	}

	rfKey, err := m.GetDatasetRefreshToken(ctx, dataset)
	if err != nil {
		return "", nil, fmt.Errorf("tokens: failed to retrieve refresh token for %q: %w", dataset, err)
	}
	if strings.TrimSpace(rfKey) == "" {
		return "", nil, fmt.Errorf("tokens: no refresh token (Ed25519 private key) found for %q to sign requests", dataset)
	}

	privKey, err := ParseEd25519PrivateKey(rfKey)
	if err != nil {
		return "", nil, fmt.Errorf("tokens: invalid Ed25519 private key for %q: %w", dataset, err)
	}

	return accessToken, privKey, nil
}

// SignURL generates a pre-signed URL containing the ?i6sig=... query parameter.
// By default, it uses time-windowed mode (16 zero bytes nonce) and unsigned body, allowing the resulting URL
// to be safely shared, downloaded, or cached across both GET and HEAD requests.
func (m *Manager) SignURL(ctx context.Context, method, pathOrURL string, query url.Values, opts ...SignOptions) (string, error) {
	var opt SignOptions
	if len(opts) > 0 {
		opt = opts[0]
	}

	parsedURL, err := url.Parse(pathOrURL)
	if err != nil {
		return "", fmt.Errorf("tokens: invalid path or url %q: %w", pathOrURL, err)
	}

	dataset := opt.Dataset
	if dataset == "" {
		dataset = extractDatasetFromURLPath(parsedURL.Path)
	}
	if dataset == "" {
		return "", fmt.Errorf("tokens: dataset identifier could not be inferred from path %q (specify SignOptions.Dataset)", parsedURL.Path)
	}

	accessToken, privKey, err := m.resolveSigningCredentials(ctx, dataset)
	if err != nil {
		return "", err
	}

	// Merge query parameters
	mergedQuery := parsedURL.Query()
	for k, vs := range query {
		for _, v := range vs {
			mergedQuery.Add(k, v)
		}
	}

	normMethod := strings.ToUpper(strings.TrimSpace(method))
	if normMethod == "" {
		normMethod = "GET"
	}

	p, err := pathz.Parse(parsedURL.Path)
	if err != nil {
		return "", fmt.Errorf("tokens: invalid path %q: %w", parsedURL.Path, err)
	}

	var nonce [16]byte
	if opt.Nonce != nil {
		nonce = *opt.Nonce
	}

	unsignedBody := true
	if opt.UnsignedBody != nil {
		unsignedBody = *opt.UnsignedBody
	}

	ttl := opt.TTL
	if ttl <= 0 {
		ttl = 5 * time.Minute
	}

	sigData := reqsign.RequestSignatureData{
		Method:      normMethod,
		Path:        p,
		Query:       mergedQuery,
		AccessToken: accessToken,
	}
	sigOpts := reqsign.RequestSignatureOptions{
		PrivKey:      privKey,
		TTL:          ttl,
		Nonce:        nonce,
		UnsignedBody: unsignedBody,
	}

	sigHeader, err := reqsign.BuildRequestSignature(sigData, sigOpts)
	if err != nil {
		return "", fmt.Errorf("tokens: failed to build url signature: %w", err)
	}

	mergedQuery.Set("i6sig", sigHeader)
	parsedURL.RawQuery = mergedQuery.Encode()

	return parsedURL.String(), nil
}

// SignRequest signs an HTTP request and returns the headers map containing {"X-I6-Signature": "<signature>"}.
// For mutating requests (POST, PUT, DELETE), it enforces body SHA-256 validation by default and generates
// a random 16-byte single-use nonce for anti-replay protection unless overridden in SignOptions.
func (m *Manager) SignRequest(ctx context.Context, method, pathOrURL string, query url.Values, bodyBytes []byte, opts ...SignOptions) (map[string]string, error) {
	var opt SignOptions
	if len(opts) > 0 {
		opt = opts[0]
	}

	parsedURL, err := url.Parse(pathOrURL)
	if err != nil {
		return nil, fmt.Errorf("tokens: invalid path or url %q: %w", pathOrURL, err)
	}

	dataset := opt.Dataset
	if dataset == "" {
		dataset = extractDatasetFromURLPath(parsedURL.Path)
	}
	if dataset == "" {
		return nil, fmt.Errorf("tokens: dataset identifier could not be inferred from path %q (specify SignOptions.Dataset)", parsedURL.Path)
	}

	accessToken, privKey, err := m.resolveSigningCredentials(ctx, dataset)
	if err != nil {
		return nil, err
	}

	mergedQuery := parsedURL.Query()
	for k, vs := range query {
		for _, v := range vs {
			mergedQuery.Add(k, v)
		}
	}

	normMethod := strings.ToUpper(strings.TrimSpace(method))
	if normMethod == "" {
		return nil, fmt.Errorf("tokens: method cannot be empty")
	}

	p, err := pathz.Parse(parsedURL.Path)
	if err != nil {
		return nil, fmt.Errorf("tokens: invalid path %q: %w", parsedURL.Path, err)
	}

	var nonce [16]byte
	if opt.Nonce != nil {
		nonce = *opt.Nonce
	} else if normMethod == "GET" || normMethod == "HEAD" {
		// Time-windowed zero-nonce for read operations
		nonce = [16]byte{}
	} else {
		// Fresh random 128-bit nonce for mutations
		if _, err := io.ReadFull(rand.Reader, nonce[:]); err != nil {
			return nil, fmt.Errorf("tokens: failed to generate random anti-replay nonce: %w", err)
		}
	}

	unsignedBody := false
	if opt.UnsignedBody != nil {
		unsignedBody = *opt.UnsignedBody
	}

	ttl := opt.TTL
	if ttl <= 0 {
		ttl = 5 * time.Minute
	}

	sigData := reqsign.RequestSignatureData{
		Method:      normMethod,
		Path:        p,
		Query:       mergedQuery,
		AccessToken: accessToken,
	}
	if !unsignedBody {
		h := sha256.Sum256(bodyBytes)
		sigData.BodyHash = h[:]
	}

	sigOpts := reqsign.RequestSignatureOptions{
		PrivKey:      privKey,
		TTL:          ttl,
		Nonce:        nonce,
		UnsignedBody: unsignedBody,
	}

	sigHeader, err := reqsign.BuildRequestSignature(sigData, sigOpts)
	if err != nil {
		return nil, fmt.Errorf("tokens: failed to build request signature: %w", err)
	}

	return map[string]string{
		"X-I6-Signature": sigHeader,
	}, nil
}
