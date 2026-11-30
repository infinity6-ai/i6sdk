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
		require.Contains(t, out, "funnel")
		require.Contains(t, out, "coverage")
		require.Contains(t, out, "display-metrics-status")
		require.Contains(t, out, "attached-revenue")
	})

	t.Run("Emits aliases in quiet format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--format", "quiet"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "funnel\n")
		require.Contains(t, out, "coverage\n")
	})
}
