package builder

import (
	"testing"

	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/execllel/pipellel/pipellelcmd"
	"github.com/stretchr/testify/require"
)

func TestUnitBuilderCobraMount(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	cmd := pipellelcmd.New(hub, pipellelcmd.Options{
		Use:   "build",
		Short: "Infinity6 SDK monorepo build tool",
	})
	require.NotNil(t, cmd)

	subCmdNames := make([]string, 0)
	for _, sc := range cmd.Commands() {
		subCmdNames = append(subCmdNames, sc.Name())
	}

	require.Contains(t, subCmdNames, "clean")
	require.Contains(t, subCmdNames, "tidy")
	require.Contains(t, subCmdNames, "lint")
	require.Contains(t, subCmdNames, "fmt")
	require.Contains(t, subCmdNames, "codegen")
	require.Contains(t, subCmdNames, "update")
	require.Contains(t, subCmdNames, "local-release")
	require.Contains(t, subCmdNames, "test")
	require.Contains(t, subCmdNames, "test-web")
	require.Contains(t, subCmdNames, "test-remote")
	require.Contains(t, subCmdNames, "work-init")
	require.Contains(t, subCmdNames, "version")
	require.Contains(t, subCmdNames, "version-inc")
	require.Contains(t, subCmdNames, "comp")
	require.Contains(t, subCmdNames, "release")
	require.Contains(t, subCmdNames, "code")
	require.Contains(t, subCmdNames, "dep")
	require.Contains(t, subCmdNames, "bundle")
	require.Contains(t, subCmdNames, "verify")

	// Find "code is-clean" subcommand
	codeIsCleanCmd, _, err := cmd.Find([]string{"code", "is-clean"})
	require.NoError(t, err)
	require.NotNil(t, codeIsCleanCmd)
	require.Equal(t, "is-clean", codeIsCleanCmd.Name())

	// Find "release check" subcommand
	releaseCheckCmd, _, err := cmd.Find([]string{"release", "check"})
	require.NoError(t, err)
	require.NotNil(t, releaseCheckCmd)
	require.Equal(t, "check", releaseCheckCmd.Name())

	// Find "release edge" subcommand
	releaseEdgeCmd, _, err := cmd.Find([]string{"release", "edge"})
	require.NoError(t, err)
	require.NotNil(t, releaseEdgeCmd)
	require.Equal(t, "edge", releaseEdgeCmd.Name())

	// Find "release local" subcommand
	releaseLocalCmd, _, err := cmd.Find([]string{"release", "local"})
	require.NoError(t, err)
	require.NotNil(t, releaseLocalCmd)
	require.Equal(t, "local", releaseLocalCmd.Name())

	// Find "release exists" and "release not-exists" subcommands
	releaseExistsCmd, _, err := cmd.Find([]string{"release", "exists"})
	require.NoError(t, err)
	require.NotNil(t, releaseExistsCmd)
	require.Equal(t, "exists", releaseExistsCmd.Name())

	releaseNotExistsCmd, _, err := cmd.Find([]string{"release", "not-exists"})
	require.NoError(t, err)
	require.NotNil(t, releaseNotExistsCmd)
	require.Equal(t, "not-exists", releaseNotExistsCmd.Name())

	// Find "release drop" subcommand
	releaseDropCmd, _, err := cmd.Find([]string{"release", "drop"})
	require.NoError(t, err)
	require.NotNil(t, releaseDropCmd)
	require.Equal(t, "drop", releaseDropCmd.Name())

	// Find "release push" subcommand
	releasePushCmd, _, err := cmd.Find([]string{"release", "push"})
	require.NoError(t, err)
	require.NotNil(t, releasePushCmd)
	require.Equal(t, "push", releasePushCmd.Name())

	// Find "release do" subcommand
	releaseDoCmd, _, err := cmd.Find([]string{"release", "do"})
	require.NoError(t, err)
	require.NotNil(t, releaseDoCmd)
	require.Equal(t, "do", releaseDoCmd.Name())

	// Find "dep set-gox" and "dep set-sdk" subcommands
	setGoxCmd, _, err := cmd.Find([]string{"dep", "set-gox"})
	require.NoError(t, err)
	require.NotNil(t, setGoxCmd)
	require.Equal(t, "set-gox", setGoxCmd.Name())

	setSdkCmd, _, err := cmd.Find([]string{"dep", "set-sdk"})
	require.NoError(t, err)
	require.NotNil(t, setSdkCmd)
	require.Equal(t, "set-sdk", setSdkCmd.Name())

	// Find "comp sdkweb update" and "comp sdkweb bundle"
	compSub, _, err := cmd.Find([]string{"comp", "sdkweb", "update"})
	require.NoError(t, err)
	require.NotNil(t, compSub)
	require.Equal(t, "update", compSub.Name())

	compBundleSub, _, err := cmd.Find([]string{"comp", "sdkweb", "bundle"})
	require.NoError(t, err)
	require.NotNil(t, compBundleSub)
	require.Equal(t, "bundle", compBundleSub.Name())

	compTestSub, _, err := cmd.Find([]string{"comp", "sdkweb", "test"})
	require.NoError(t, err)
	require.NotNil(t, compTestSub)
	require.Equal(t, "test", compTestSub.Name())
}
