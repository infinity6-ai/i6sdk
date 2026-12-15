package cmdlist_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash/cmdlist"
	"github.com/stretchr/testify/require"
)

func TestUnitDashList(t *testing.T) {
	t.Run("Renders query catalog in table format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-dash-funnel")
		require.Contains(t, out, "relevance-fashion-dash-coverage")
		require.Contains(t, out, "relevance-fashion-dash-display-metrics-status")
		require.Contains(t, out, "relevance-fashion-dash-attached-revenue")
	})

	t.Run("Emits query IDs in quiet format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--format", "quiet"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-dash-funnel\n")
		require.Contains(t, out, "relevance-fashion-dash-coverage\n")
	})
}
