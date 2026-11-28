package cmdingest_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdIngest(t *testing.T) {
	ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

	t.Run("Ingest command group has all subcommands", func(t *testing.T) {
		cmd := cmdingest.New(ctx)
		subcommands := make(map[string]bool)
		for _, sub := range cmd.Commands() {
			subcommands[sub.Name()] = true
		}
		require.True(t, subcommands["upload"])
		require.True(t, subcommands["get-url"])
		require.True(t, subcommands["summary"])
	})

	t.Run("Ingest help displays subcommands", func(t *testing.T) {
		cmd := cmdingest.New(ctx)
		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--help"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "upload")
		require.Contains(t, out, "get-url")
		require.Contains(t, out, "summary")
	})
}
