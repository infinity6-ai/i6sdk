package version_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/stretchr/testify/require"
)

func TestUnitVersion(t *testing.T) {
	v := version.Version()
	require.NotEmpty(t, v)
	require.Regexp(t, `^v\d+\.\d+\.\d+$`, v)
}

func TestUnitVersionCustom(t *testing.T) {
	defer version.SetCustomVersion("")

	version.SetCustomVersion("v0.0.55-edge.cc3cd2a")
	require.Equal(t, "v0.0.55-edge.cc3cd2a", version.Version())

	version.SetCustomVersion("")
	require.Regexp(t, `^v\d+\.\d+\.\d+$`, version.Version())
}
