package tokens

import (
	"context"
	"fmt"
	"sync"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzaccess"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzingest"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

const (
	// DefaultSkewSeconds is the default clock skew window applied before token expiration.
	DefaultSkewSeconds = 30.0
)

// ManagerOptions holds configuration parameters for the Token Manager.
type ManagerOptions struct {
	Store        tokenstore.Store
	Apis         *sdkspecz.SdkApis
	UserzBaseUrl *urlz.Url
	InitialToken string
}

// Manager orchestrates storage, double-checked locking renewal, and derivation of access tokens.
type Manager struct {
	store        tokenstore.Store
	apis         *sdkspecz.SdkApis
	userzBaseUrl *urlz.Url
	initialToken string

	refreshMu sync.Mutex
	datasetMu sync.Mutex
}

// New creates a new token Manager instance.
func New(opts ManagerOptions) *Manager {
	store := opts.Store
	if store == nil {
		store = tokenstore.NewMemory()
	}
	return &Manager{
		store:        store,
		apis:         opts.Apis,
		userzBaseUrl: opts.UserzBaseUrl,
		initialToken: opts.InitialToken,
	}
}

// Store returns the underlying token persistence store.
func (m *Manager) Store() tokenstore.Store {
	return m.store
}

// SetStore updates the token persistence store.
func (m *Manager) SetStore(s tokenstore.Store) {
	m.store = s
}

// ClearTokens deletes all stored user and dataset tokens.
func (m *Manager) ClearTokens(ctx context.Context) error {
	if err := m.RemoveUserToken(ctx); err != nil {
		return err
	}
	if err := m.store.DeletePrefix(ctx, DatasetTokenPrefix); err != nil {
		return fmt.Errorf("failed to delete dataset tokens: %w", err)
	}
	if err := m.store.DeletePrefix(ctx, DatasetRefreshPrefix); err != nil {
		return fmt.Errorf("failed to delete dataset refresh tokens: %w", err)
	}
	return nil
}

// Execute runs a tokens workflow function.
func (m *Manager) Execute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	switch f := fn.(type) {
	case *tokenzaccess.Func:
		return m.executeTokensAccess(ctx, f)
	case *tokenzingest.Func:
		return m.executeTokensIngest(ctx, f)
	case *tokenzregister.Func:
		return m.executeTokensRegister(ctx, f)
	default:
		return 400, fmt.Errorf("tokens: unsupported sdkfunc type %T (id %q)", fn, fn.SdkFuncSpec().Id)
	}
}
