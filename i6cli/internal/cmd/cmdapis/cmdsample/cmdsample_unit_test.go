package cmdsample_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdsample"
	"github.com/stretchr/testify/require"
)

func TestUnitApisSample(t *testing.T) {
	t.Run("Outputs pretty JSON sample for valid API ID", func(t *testing.T) {
		cmd := cmdsample.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"dataset-create-customer-portal"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"params": {`)
		require.Contains(t, out, `"dataset": ""`)
		require.Contains(t, out, `"payload": {`)
		require.Contains(t, out, `"return_url": ""`)
		require.Contains(t, out, `"locale": ""`)
	})

	t.Run("Outputs compact JSON sample with -f jsonc", func(t *testing.T) {
		cmd := cmdsample.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"dataset-create-customer-portal", "-f", "jsonc"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `{"params":{"dataset":""},"payload":{"locale":"","return_url":""}}`)
	})

	t.Run("Fails with not found for unknown API", func(t *testing.T) {
		cmd := cmdsample.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"non-existent-api-id"})

		err := cmd.ExecuteContext(t.Context())
		require.Error(t, err)
		require.Contains(t, err.Error(), "not found")
	})
}
