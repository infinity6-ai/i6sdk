package builder

import (
	"path/filepath"
	"slices"
	"testing"

	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/execllel/pipellel/pipellelcmd"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/stretchr/testify/require"
)

// repoRoot resolves the repository root relative to this test file.
func repoRoot(t *testing.T) string {
	t.Helper()
	root, err := filepath.Abs("../../..")
	require.NoError(t, err)
	return root
}

func TestUnitBuilderRegistration(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	rootTargets := []string{
		"clean", "tidy", "lint", "fmt", "codegen",
		"update", "local-release", "work-init", "version", "version-inc",
		"test", "test-source", "test-unit", "test-web", "test-remote",
		"dispatch", "bundle", "verify",
		"tidy-root", "lint-root", "fmt-root", "test-root",
	}

	for _, target := range rootTargets {
		p, exists := hub.Get(target)
		require.True(t, exists, "missing root target: %s", target)
		require.Nil(t, p.Group, "root target %s should not have a group", target)
	}
}

func TestUnitBuilderComponentPipes(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	for _, c := range comps.All() {
		comp := c.Name
		expectedPipes := []string{
			"comp-" + comp + "-clean",
			"comp-" + comp + "-tidy",
			"comp-" + comp + "-lint",
			"comp-" + comp + "-fmt",
			"comp-" + comp + "-codegen",
			"comp-" + comp + "-version",
			"comp-" + comp + "-update",
			"comp-" + comp + "-local-release",
			"comp-" + comp + "-test-source",
			"comp-" + comp + "-test-unit",
			"comp-" + comp + "-test-remote",
			"comp-" + comp + "-test",
		}

		for _, pipeName := range expectedPipes {
			p, exists := hub.Get(pipeName)
			require.True(t, exists, "missing pipe: %s", pipeName)
			require.NotNil(t, p.Group, "pipe %s must have a group", pipeName)
			require.Equal(t, comp, p.Group.Name)
		}

		// Web tests
		if comps.HasWebTest(comp) {
			_, exists := hub.Get("comp-" + comp + "-test-web")
			require.True(t, exists, "expected %s to have test-web", comp)
		}

		// Script tests
		if comps.HasTestScript(root, comp) {
			_, exists := hub.Get("comp-" + comp + "-test-script")
			require.True(t, exists, "expected %s to have test-script", comp)
		}

		// Bundlers
		if comps.HasBundle(comp) {
			_, exists := hub.Get("comp-" + comp + "-bundle")
			require.True(t, exists, "expected %s to have bundle", comp)
		}
	}
}

func TestUnitBuilderDAGDependencies(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	// sdkcorez update depends on versionz update
	sdkcorezUpdate, ok := hub.Get("comp-sdkcorez-update")
	require.True(t, ok)
	require.Contains(t, sdkcorezUpdate.Deps, "comp-versionz-update")

	// sdkcorez local-release depends on versionz local-release
	sdkcorezLocalRelease, ok := hub.Get("comp-sdkcorez-local-release")
	require.True(t, ok)
	require.Contains(t, sdkcorezLocalRelease.Deps, "comp-versionz-local-release")

	// forgez update depends on mold, sdkspecz, apidatasetz, apiuserz, sdkcorez, versionz
	forgezUpdate, ok := hub.Get("comp-forgez-update")
	require.True(t, ok)
	require.Contains(t, forgezUpdate.Deps, "comp-mold-update")
	require.Contains(t, forgezUpdate.Deps, "comp-sdkspecz-update")
	require.Contains(t, forgezUpdate.Deps, "comp-sdkcorez-update")
	require.Contains(t, forgezUpdate.Deps, "comp-versionz-update")

	// Component unit tests depend on component update
	sdkcorezTestUnit, ok := hub.Get("comp-sdkcorez-test-unit")
	require.True(t, ok)
	require.Contains(t, sdkcorezTestUnit.Deps, "comp-sdkcorez-update")

	// Root test depends on root update
	rootTest, ok := hub.Get("test")
	require.True(t, ok)
	require.Contains(t, rootTest.Deps, "update")

	// Root verify depends on root update (must not run before all SDK codegen finishes)
	verifyPipe, ok := hub.Get("verify")
	require.True(t, ok)
	require.Contains(t, verifyPipe.Deps, "update", "verify must depend on root update")

	// Root local-release depends on component local-releases
	rootLocalRelease, ok := hub.Get("local-release")
	require.True(t, ok)
	require.Contains(t, rootLocalRelease.Deps, "comp-versionz-local-release")
	require.Contains(t, rootLocalRelease.Deps, "comp-sdkcorez-local-release")
	require.Contains(t, rootLocalRelease.Deps, "comp-forgez-local-release")

	// Release pre-flight gate: verify working tree is clean first, then run test suite
	releaseCheck, ok := hub.Get("release-check")
	require.True(t, ok)
	require.NotNil(t, releaseCheck)

	releaseCodegenClean, ok := hub.Get("release-codegen-clean")
	require.True(t, ok)
	require.NotNil(t, releaseCodegenClean)
	require.Contains(t, releaseCodegenClean.Deps, "release-check", "release-codegen-clean must depend on release-check")

	versionzLocalRelease, ok := hub.Get("comp-versionz-local-release")
	require.True(t, ok)
	require.Contains(t, versionzLocalRelease.Deps, "release-check", "versionz local release must require release-check preflight")
	require.Contains(t, versionzLocalRelease.Deps, "release-codegen-clean", "versionz local release must require codegen and cleanliness verification")

	// Release do depends on local-release
	releaseDo, ok := hub.Get("release-do")
	require.True(t, ok)
	require.Contains(t, releaseDo.Deps, "local-release", "release-do must depend on local-release")
}

func TestUnitBuilderRemoteTestIsolation(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	// Verify root test does NOT contain test-remote anywhere in its deps
	rootTest, ok := hub.Get("test")
	require.True(t, ok)
	require.False(t, slices.Contains(rootTest.Deps, "test-remote"), "root test must never depend on test-remote")

	for _, depName := range rootTest.Deps {
		require.False(t, slices.Contains([]string{"test-remote", "comp-*-test-remote"}, depName))
	}

	// Verify no component standard test depends on test-remote
	for _, c := range comps.All() {
		comp := c.Name
		compTest, ok := hub.Get("comp-" + comp + "-test")
		require.True(t, ok)
		require.False(t, slices.Contains(compTest.Deps, "comp-"+comp+"-test-remote"),
			"%s standard test must never depend on test-remote", comp)
	}
}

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
