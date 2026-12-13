package tokens_test

import (
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitSqliteStore(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()
	dbPath := filepath.Join(tmpDir, "test_tokens.db")

	u, err := urlz.Parse("file://" + filepath.ToSlash(dbPath))
	require.NoError(t, err)

	store, err := tokens.NewSqliteStore(u)
	require.NoError(t, err)
	defer store.Close()

	// 1. Get non-existent
	val, err := store.Get(ctx, "missing_key")
	require.NoError(t, err)
	require.Empty(t, val)

	// 2. Set and Get
	err = store.Set(ctx, "key_a", "val_a")
	require.NoError(t, err)
	val, err = store.Get(ctx, "key_a")
	require.NoError(t, err)
	require.Equal(t, "val_a", val)

	// 3. Upsert
	err = store.Set(ctx, "key_a", "val_a_updated")
	require.NoError(t, err)
	val, err = store.Get(ctx, "key_a")
	require.NoError(t, err)
	require.Equal(t, "val_a_updated", val)

	// 4. Prefix operations
	err = store.Set(ctx, "prefix:1", "p1")
	require.NoError(t, err)
	err = store.Set(ctx, "prefix:2", "p2")
	require.NoError(t, err)
	err = store.Set(ctx, "other:1", "o1")
	require.NoError(t, err)

	items, err := store.ListPrefix(ctx, "prefix:")
	require.NoError(t, err)
	require.Len(t, items, 2)
	require.Equal(t, "p1", items["prefix:1"])
	require.Equal(t, "p2", items["prefix:2"])

	// 5. DeletePrefix
	err = store.DeletePrefix(ctx, "prefix:")
	require.NoError(t, err)
	items, err = store.ListPrefix(ctx, "prefix:")
	require.NoError(t, err)
	require.Empty(t, items)

	// 6. Delete
	err = store.Delete(ctx, "key_a")
	require.NoError(t, err)
	val, err = store.Get(ctx, "key_a")
	require.NoError(t, err)
	require.Empty(t, val)
}
