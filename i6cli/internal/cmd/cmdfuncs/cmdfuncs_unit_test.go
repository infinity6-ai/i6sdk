package cmdfuncs_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdFuncs(t *testing.T) {
	t.Run("Root funcs command lists all groups and legacy commands", func(t *testing.T) {
		cmd := cmdfuncs.New(t.Context())
		require.NotNil(t, cmd)

		subCmds := make(map[string]bool)
		for _, c := range cmd.Commands() {
			subCmds[c.Name()] = true
		}

		// Legacy commands
		require.True(t, subCmds["list"])
		require.True(t, subCmds["describe"])
		require.True(t, subCmds["call"])
		require.True(t, subCmds["sample"])

		// Group commands
		require.True(t, subCmds["relevance"])
		require.True(t, subCmds["infer"])
		require.True(t, subCmds["dash"])
		require.True(t, subCmds["ingest"])
		require.True(t, subCmds["tokens"])
		require.True(t, subCmds["auth"])
	})

	t.Run("Relevance group lists functions with action subcommands", func(t *testing.T) {
		cmd := cmdfuncs.New(t.Context())
		relCmd, _, err := cmd.Find([]string{"relevance"})
		require.NoError(t, err)
		require.NotNil(t, relCmd)

		actions := make(map[string]bool)
		for _, c := range relCmd.Commands() {
			actions[c.Name()] = true
		}
		require.True(t, actions["fashion-fbt"])
		require.True(t, actions["fashion-dash-funnel"])

		fbtCmd, _, err := relCmd.Find([]string{"fashion-fbt"})
		require.NoError(t, err)
		require.NotNil(t, fbtCmd)

		subActions := make(map[string]bool)
		for _, c := range fbtCmd.Commands() {
			subActions[c.Name()] = true
		}
		require.True(t, subActions["describe"])
		require.True(t, subActions["sample"])
		require.True(t, subActions["call"])
	})

	t.Run("Hierarchical describe outputs descriptor", func(t *testing.T) {
		cmd := cmdfuncs.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"relevance", "fashion-fbt", "describe"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-fbt")
		require.Contains(t, out, "client_infer")
	})

	t.Run("Hierarchical sample outputs json template", func(t *testing.T) {
		cmd := cmdfuncs.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"relevance", "fashion-fbt", "sample"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"input": {`)
		require.Contains(t, out, `"partitions": {`)
	})
}
