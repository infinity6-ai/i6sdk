package builder

import (
	"slices"
	"testing"

	"github.com/infinity6-ai/execllel/pipellel"
	"github.com/infinity6-ai/i6sdk/_build/internal/comps"
	"github.com/stretchr/testify/require"
)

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

	// forgez update depends on sdkspecz, apidatasetz, apiuserz, sdkcorez, versionz
	forgezUpdate, ok := hub.Get("comp-forgez-update")
	require.True(t, ok)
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

func TestUnitBuilderLocalReleaseSerialization(t *testing.T) {
	root := repoRoot(t)
	hub := pipellel.NewHub()
	Register(hub, root)

	allComps := comps.All()
	require.Greater(t, len(allComps), 1, "expected multiple components")

	for i := 1; i < len(allComps); i++ {
		prevComp := allComps[i-1]
		currComp := allComps[i]

		currPipe, ok := hub.Get("comp-" + currComp.Name + "-local-release")
		require.True(t, ok)

		require.Contains(t, currPipe.Deps, "comp-"+prevComp.Name+"-local-release",
			"component %s local-release must depend on previous component %s local-release", currComp.Name, prevComp.Name)
	}
}
