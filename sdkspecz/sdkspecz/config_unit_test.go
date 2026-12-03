package sdkspecz_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkConfigPresets(t *testing.T) {
	// Production
	prod := sdkspecz.DefaultConfig()
	require.Equal(t, "https://decsuite.app.rs.infinity6.ai", prod.Urls.Decsuite)
	require.Equal(t, "https://tfinfer.app.lb.infinity6.ai", prod.Urls.Tfinfer)
	require.Equal(t, "https://userz.app.rs.infinity6.ai", prod.Urls.Userz)

	// Sandbox
	sandbox := sdkspecz.SandboxConfig()
	require.Equal(t, "https://decsuite.sandbox.rs.infinity6.ai", sandbox.Urls.Decsuite)
	require.Equal(t, "https://tfinfer.sandbox.lb.infinity6.ai", sandbox.Urls.Tfinfer)
	require.Equal(t, "https://userz.sandbox.rs.infinity6.ai", sandbox.Urls.Userz)

	// Staging
	staging := sdkspecz.StagingConfig()
	require.Equal(t, "https://decsuite.staging.rs.infinity6.ai", staging.Urls.Decsuite)
	require.Equal(t, "https://tfinfer.staging.lb.infinity6.ai", staging.Urls.Tfinfer)
	require.Equal(t, "https://userz.staging.rs.infinity6.ai", staging.Urls.Userz)
}
