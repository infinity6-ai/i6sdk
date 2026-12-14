package client

import (
	"context"
)

// TokenProvider defines the interface for dynamic or static bearer token retrieval.
type TokenProvider interface {
	// Token retrieves a bearer token string valid for API authorization.
	Token(ctx context.Context) (string, error)
}

// StaticToken implements TokenProvider using a fixed token string.
type StaticToken string

// Token returns the static token string.
func (s StaticToken) Token(_ context.Context) (string, error) {
	return string(s), nil
}

// TokenFunc implements TokenProvider using an arbitrary function.
type TokenFunc func(ctx context.Context) (string, error)

// Token invokes the underlying function to obtain a token.
func (f TokenFunc) Token(ctx context.Context) (string, error) {
	return f(ctx)
}
