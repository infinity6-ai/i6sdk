package dash_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/dash"
	"github.com/stretchr/testify/require"
)

func TestUnitPartitionsKey(t *testing.T) {
	t.Run("Empty partitions returns default", func(t *testing.T) {
		require.Equal(t, "default", dash.PartitionsKey(nil))
		require.Equal(t, "default", dash.PartitionsKey(map[string]string{}))
	})

	t.Run("Deterministic alphabetical sorting of partitions", func(t *testing.T) {
		input := map[string]string{
			"store_id": "99",
			"category": "fashion",
			"region":   "us-east",
		}
		expected := "category_fashion-region_us-east-store_id_99"
		require.Equal(t, expected, dash.PartitionsKey(input))
	})
}

func TestUnitPartitionPath(t *testing.T) {
	t.Run("Empty partitions returns empty string", func(t *testing.T) {
		require.Equal(t, "", dash.PartitionPath(nil))
		require.Equal(t, "", dash.PartitionPath(map[string]string{}))
	})

	t.Run("Builds canonical hive path sorted alphabetically", func(t *testing.T) {
		input := map[string]string{
			"version":  "v1",
			"store_id": "100",
		}
		require.Equal(t, "store_id=100/version=v1", dash.PartitionPath(input))
	})
}
