package forgesdk_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgesdk"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkVerify(t *testing.T) {
	ctx := t.Context()

	results, err := forgesdk.Verify(ctx)
	require.NoError(t, err)
	require.Len(t, results, 3)

	for _, r := range results {
		require.True(t, r.Passed, "conformance check failed for %s", r.Language)
		require.NotEmpty(t, r.Checks)
		for _, c := range r.Checks {
			require.True(t, c.Passed, "check %s failed: %s", c.Name, c.Message)
		}
	}
}
