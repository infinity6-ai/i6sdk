package cmdlist_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdlist"
	"github.com/stretchr/testify/require"
)

func TestUnitInferList(t *testing.T) {
	t.Run("Renders model catalog in table format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "relevance")
		require.Contains(t, out, "v1")
		require.Contains(t, out, "ingest-stream-relevance-fashion-infer-event-fbt")
	})

	t.Run("Emits model IDs in quiet format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--format", "quiet"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt\n")
	})
}
