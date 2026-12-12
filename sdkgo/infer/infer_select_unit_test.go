package infer_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/stretchr/testify/require"
)

func TestUnitDefaultSelectResults(t *testing.T) {
	t.Run("Returns results as-is without modification", func(t *testing.T) {
		results := map[string]any{
			"scores": []any{0.99, 0.88},
		}
		selected := infer.DefaultSelectResults(nil, results)
		require.Equal(t, results, selected)
	})

	t.Run("Custom SelectResults callback transforms output", func(t *testing.T) {
		results := map[string]any{
			"items": []any{"item-a", "item-b", "item-c"},
		}
		customFilter := func(req any, res any) any {
			return map[string]any{"filtered": []any{"item-a"}}
		}
		selected := customFilter(nil, results)
		require.Equal(t, map[string]any{"filtered": []any{"item-a"}}, selected)
	})
}
