package cmdlist_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdlist"
	"github.com/stretchr/testify/require"
)

func TestUnitApisList(t *testing.T) {
	t.Run("Renders APIs list in table format", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user-auth-me-get")
		require.Contains(t, out, "dataset-datasets-list")
		require.Contains(t, out, "pipe-list")
		require.Contains(t, out, "tf-model-metadata-get")
		require.Contains(t, out, "userz")
		require.Contains(t, out, "decsuite")
		require.Contains(t, out, "tfinfer")
		})

		t.Run("Filters APIs by service", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--service", "userz"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "user-auth-me-get")
		require.NotContains(t, out, "dataset-datasets-list")
		})

		t.Run("Filters APIs by group", func(t *testing.T) {
		cmd := cmdlist.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--group", "dataset"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "dataset-datasets-list")
		require.NotContains(t, out, "user-auth-me-get")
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
		require.Contains(t, out, "user-auth-me-get\n")
		require.Contains(t, out, "dataset-datasets-list\n")
	})
}
