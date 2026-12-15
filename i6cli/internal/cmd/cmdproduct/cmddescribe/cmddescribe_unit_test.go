package cmddescribe_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmddescribe"
	"github.com/stretchr/testify/require"
)

func TestUnitFuncsDescribe(t *testing.T) {
	t.Run("Describes function by exact ID in table format", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"relevance-fashion-dash-funnel"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-dash-funnel")
		require.Contains(t, out, "client_query")
		require.Contains(t, out, "Sample Request")
	})

	t.Run("Describes function by suffix alias in JSON format", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"funnel", "--format", "json"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"id": "relevance-fashion-dash-funnel"`)
		require.Contains(t, out, `"schema_partitions"`)
		require.Contains(t, out, `"schema_output"`)
		require.Contains(t, out, `"sample"`)
	})

	t.Run("Describes function with scoped group/action syntax", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"relevance/fashion-fbt"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "client_infer")
	})

	t.Run("Describes relevance/fashion-fbt with scoped syntax", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"relevance/fashion-fbt"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "client_infer")
	})

	t.Run("Describes relevance/fashion-dash-funnel with scoped syntax", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"relevance/fashion-dash-funnel"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-dash-funnel")
		require.Contains(t, out, "client_query")
	})

	t.Run("Fails with NotFound for unknown function", func(t *testing.T) {
		cmd := cmddescribe.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"unknown-function-id"})

		err := cmd.ExecuteContext(t.Context())
		require.Error(t, err)
		require.Contains(t, err.Error(), "not found")
	})
}
