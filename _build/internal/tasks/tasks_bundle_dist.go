package tasks

import (
	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// BundleDist builds all distribution packages (CLI cross-compiled binaries,
// Python SDK wheel & sdist, Web SDK esbuild bundle & declaration bundle)
// and stages them into dist/ ready for GitHub Pages synchronization.
func BundleDist(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	BundleCli(r, repoDir, version, isEdge)
	BundleSdkPy(r, repoDir, version, isEdge)
	BundleSdkWeb(r, repoDir, version, isEdge)
}
