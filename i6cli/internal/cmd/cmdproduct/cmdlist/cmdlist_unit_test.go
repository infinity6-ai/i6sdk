package cmdlist_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmdlist"
	"github.com/stretchr/testify/require"
)

func TestUnitFuncsList(t *testing.T) {
	t.Run("Renders function list in table format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "client_infer")
		require.Contains(t, out, "relevance-fashion-dash-funnel")
		require.Contains(t, out, "client_query")
	})

	t.Run("Filters by type client_infer", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--type", "client_infer"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.NotContains(t, out, "relevance-fashion-dash-funnel")
	})

	t.Run("Filters by group relevance", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--group", "relevance"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "relevance-fashion-dash-funnel")
	})

	t.Run("Filters by group relevance", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--group", "relevance"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "relevance-fashion-dash-funnel")
	})

	t.Run("Emits raw IDs in quiet format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--format", "quiet"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt\n")
		require.Contains(t, out, "relevance-fashion-dash-funnel\n")
	})
}
