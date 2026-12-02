package cmdsample_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdsample"
	"github.com/stretchr/testify/require"
)

func TestUnitFuncsSample(t *testing.T) {
	t.Run("Outputs pretty JSON sample for Func by ID", func(t *testing.T) {
		cmd := cmdsample.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"product-relevance-fashion-fbt"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"input": {`)
		require.Contains(t, out, `"dataset": ""`)
		require.Contains(t, out, `"skus": [`)
		require.Contains(t, out, `"partitions": {`)
		require.Contains(t, out, `"store_id": ""`)
	})

	t.Run("Outputs compact JSON sample with -f jsonc", func(t *testing.T) {
		cmd := cmdsample.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"product-relevance-fashion-fbt", "-f", "jsonc"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"dataset":""`)
		require.Contains(t, out, `"skus":[{"sku_id":""}]`)
	})

	t.Run("Fails with not found for unknown function", func(t *testing.T) {
		cmd := cmdsample.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"unknown-func-id"})

		err := cmd.ExecuteContext(t.Context())
		require.Error(t, err)
		require.Contains(t, err.Error(), "not found")
	})
}
