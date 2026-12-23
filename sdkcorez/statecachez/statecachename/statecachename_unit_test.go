package statecachename_test

import (
	"encoding/json"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/stretchr/testify/require"
)

func TestUnitStateCacheName(t *testing.T) {
	t.Run("ValidNames", func(t *testing.T) {
		valid := []string{
			"relevance_fashion_unavailable_skus",
			"unavailable-skus",
			"test",
			"ranking_v2",
			"cache-123",
		}
		for _, s := range valid {
			n, err := statecachename.Parse(s)
			require.NoError(t, err)
			require.Equal(t, s, n.String())
			require.Equal(t, s, n.Get())
			require.True(t, n.Optional().IsPresent())
		}
	})

	t.Run("InvalidNames", func(t *testing.T) {
		invalid := []string{
			"",
			"a",      // too short (needs at least 2 characters according to validator)
			"-start",  // cannot start with hyphen
			"_start",  // cannot start with underscore
			"end-",    // cannot end with hyphen
			"end_",    // cannot end with underscore
			"HasCaps", // lowercase only
			"has space",
		}
		for _, s := range invalid {
			_, err := statecachename.Parse(s)
			require.Error(t, err)
		}
	})

	t.Run("JsonRoundtrip", func(t *testing.T) {
		orig := statecachename.MustParse("my_cache-name")
		data, err := json.Marshal(orig)
		require.NoError(t, err)
		require.Equal(t, `"my_cache-name"`, string(data))

		var parsed statecachename.Name
		err = json.Unmarshal(data, &parsed)
		require.NoError(t, err)
		require.Equal(t, orig, parsed)
	})

	t.Run("BuiltinCatalog", func(t *testing.T) {
		b, ok := statecachename.LookupBuiltin(statecachename.RelevanceFashionUnavailableSkus)
		require.True(t, ok)
		require.Equal(t, statecachename.RelevanceFashionUnavailableSkus, b.Name)
		require.Equal(t, 100_000, b.MaxRows)
		require.Equal(t, 10_000, b.MaxRowSize)

		bStr, okStr := statecachename.LookupBuiltinString("relevance_fashion_unavailable_skus")
		require.True(t, okStr)
		require.Equal(t, b, bStr)

		_, notFound := statecachename.LookupBuiltinString("unknown_cache")
		require.False(t, notFound)

		all := statecachename.Builtins()
		require.NotEmpty(t, all)
		require.Contains(t, all, b)
	})
}
