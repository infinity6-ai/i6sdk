package cmdapis_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdApis(t *testing.T) {
	t.Run("Root apis command lists all groups and legacy commands", func(t *testing.T) {
		cmd := cmdapis.New(t.Context())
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
		require.True(t, subCmds["dataset"])
		require.True(t, subCmds["user"])
		require.True(t, subCmds["ingest"])
		require.True(t, subCmds["pipe"])
		require.True(t, subCmds["tf"])
	})

	t.Run("Dataset group lists endpoints with action subcommands", func(t *testing.T) {
		cmd := cmdapis.New(t.Context())
		datasetCmd, _, err := cmd.Find([]string{"dataset"})
		require.NoError(t, err)
		require.NotNil(t, datasetCmd)

		endpoints := make(map[string]bool)
		for _, c := range datasetCmd.Commands() {
			endpoints[c.Name()] = true
		}
		require.True(t, endpoints["datasets-list"])
		require.True(t, endpoints["store-create"])

		listDatasetsCmd, _, err := datasetCmd.Find([]string{"datasets-list"})
		require.NoError(t, err)
		require.NotNil(t, listDatasetsCmd)

		actions := make(map[string]bool)
		for _, c := range listDatasetsCmd.Commands() {
			actions[c.Name()] = true
		}
		require.True(t, actions["describe"])
		require.True(t, actions["sample"])
		require.True(t, actions["call"])
	})

	t.Run("Hierarchical describe outputs descriptor", func(t *testing.T) {
		cmd := cmdapis.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"dataset", "customer-portal-create", "describe", "--format", "json"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"id": "dataset-customer-portal-create"`)
		require.Contains(t, out, `"method": "POST"`)
	})

	t.Run("Hierarchical sample outputs json template", func(t *testing.T) {
		cmd := cmdapis.New(t.Context())

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"dataset", "customer-portal-create", "sample"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"params": {`)
		require.Contains(t, out, `"payload": {`)
	})
}
