package version_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkdocs/version"
	"github.com/stretchr/testify/require"
)

func TestUnitVersion(t *testing.T) {
	require.NotEmpty(t, version.Version())
}
