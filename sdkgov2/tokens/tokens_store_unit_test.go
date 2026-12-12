package tokens_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/tokens"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensStoreMemory(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		key      string
		value    string
		wantFind bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		store := tokens.NewMemoryStore()
		defer func() {
			_ = store.Close()
		}()

		if s.value != "" {
			err := store.Set(ctx, s.key, s.value)
			require.NoError(t, err)
		}

		got, err := store.Get(ctx, s.key)
		require.NoError(t, err)
		if s.wantFind {
			require.Equal(t, s.value, got)
		} else {
			require.Empty(t, got)
		}
	}

	t.Run("Get returns stored value", func(t *testing.T) {
		check(t, testScenario{
			key:      "tok-1",
			value:    "val-1",
			wantFind: true,
		})
	})

	t.Run("Get returns empty for missing key", func(t *testing.T) {
		check(t, testScenario{
			key:      "nonexistent",
			value:    "",
			wantFind: false,
		})
	})
}

func TestUnitTokensStorePrefixOperations(t *testing.T) {
	ctx := t.Context()
	store := tokens.NewMemoryStore()
	defer func() {
		_ = store.Close()
	}()

	require.NoError(t, store.Set(ctx, "prefix:a", "val_a"))
	require.NoError(t, store.Set(ctx, "prefix:b", "val_b"))
	require.NoError(t, store.Set(ctx, "other:c", "val_c"))

	t.Run("ListPrefix returns matching items", func(t *testing.T) {
		items, err := store.ListPrefix(ctx, "prefix:")
		require.NoError(t, err)
		require.Len(t, items, 2)
		require.Equal(t, "val_a", items["prefix:a"])
		require.Equal(t, "val_b", items["prefix:b"])
	})

	t.Run("DeletePrefix removes all matching items", func(t *testing.T) {
		err := store.DeletePrefix(ctx, "prefix:")
		require.NoError(t, err)

		items, err := store.ListPrefix(ctx, "prefix:")
		require.NoError(t, err)
		require.Empty(t, items)

		other, err := store.Get(ctx, "other:c")
		require.NoError(t, err)
		require.Equal(t, "val_c", other)
	})
}
