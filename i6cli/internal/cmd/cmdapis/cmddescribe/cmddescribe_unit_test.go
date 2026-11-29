package cmddescribe_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmddescribe"
	"github.com/stretchr/testify/require"
)

func TestUnitApisDescribe(t *testing.T) {
	t.Run("Describes user-auth-me API endpoint", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"user-auth-me"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user-auth-me")
		require.Contains(t, out, "GET")
		require.Contains(t, out, "/api/userz/auth/me")
		require.Contains(t, out, "userz")
	})

	t.Run("Fails with not found for non-existent API", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"unknown-api-endpoint"})

		err := cmd.ExecuteContext(t.Context())
		require.Error(t, err)
		require.Contains(t, err.Error(), "not found")
	})
}
