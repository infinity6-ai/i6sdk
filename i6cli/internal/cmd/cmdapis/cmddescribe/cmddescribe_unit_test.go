package cmddescribe_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmddescribe"
	"github.com/stretchr/testify/require"
)

func TestUnitApisDescribe(t *testing.T) {
	t.Run("Describes user-auth-me-get API endpoint", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"user-auth-me-get"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user-auth-me-get")
		require.Contains(t, out, "GET")
		require.Contains(t, out, "/api/userz/auth/me")
		require.Contains(t, out, "userz")
		require.Contains(t, out, "Sample Request")
	})

	t.Run("Describes API endpoint with JSON format including sample", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"dataset-customer-portal-create", "--format", "json"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"id": "dataset-customer-portal-create"`)
		require.Contains(t, out, `"sample"`)
		require.Contains(t, out, `"return_url": ""`)
	})

	t.Run("Describes API endpoint with scoped group/action syntax", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"user/auth-me-get"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user-auth-me-get")
		require.Contains(t, out, "GET")
		require.Contains(t, out, "/api/userz/auth/me")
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
