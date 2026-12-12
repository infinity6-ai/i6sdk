package tokenstore_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/stretchr/testify/require"
)

func TestUnitMemoryTokenStore(t *testing.T) {
	ctx := t.Context()
	store := tokenstore.NewMemory()
	require.NotNil(t, store)
	defer func() {
		_ = store.Close()
	}()

	t.Run("Get missing key returns empty string", func(t *testing.T) {
		val, err := store.Get(ctx, "nonexistent")
		require.NoError(t, err)
		require.Empty(t, val)
	})

	t.Run("Set and Get stores and retrieves value", func(t *testing.T) {
		err := store.Set(ctx, "access_token", "jwt-token-123")
		require.NoError(t, err)

		val, err := store.Get(ctx, "access_token")
		require.NoError(t, err)
		require.Equal(t, "jwt-token-123", val)
	})

	t.Run("Delete removes key from store", func(t *testing.T) {
		err := store.Set(ctx, "refresh_token", "ref-xyz")
		require.NoError(t, err)

		err = store.Delete(ctx, "refresh_token")
		require.NoError(t, err)

		val, err := store.Get(ctx, "refresh_token")
		require.NoError(t, err)
		require.Empty(t, val)
	})

	t.Run("Prefix listing and deletion", func(t *testing.T) {
		err := store.Set(ctx, "i6_ds:alpha", "val_a")
		require.NoError(t, err)
		err = store.Set(ctx, "i6_ds:beta", "val_b")
		require.NoError(t, err)
		err = store.Set(ctx, "i6_rf:gamma", "val_c")
		require.NoError(t, err)

		list, err := store.ListPrefix(ctx, "i6_ds:")
		require.NoError(t, err)
		require.Len(t, list, 2)
		require.Equal(t, "val_a", list["i6_ds:alpha"])
		require.Equal(t, "val_b", list["i6_ds:beta"])

		err = store.DeletePrefix(ctx, "i6_ds:")
		require.NoError(t, err)

		listAfter, err := store.ListPrefix(ctx, "i6_ds:")
		require.NoError(t, err)
		require.Empty(t, listAfter)

		// Non-matching prefix remains intact
		rem, err := store.Get(ctx, "i6_rf:gamma")
		require.NoError(t, err)
		require.Equal(t, "val_c", rem)
	})
}
