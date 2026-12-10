package tasks

import (
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/execllel/must"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// SetPyprojectVersion updates the version = "..." field in a pyproject.toml file.
func SetPyprojectVersion(pyprojectPath, newVersion string) error {
	data, err := os.ReadFile(pyprojectPath)
	if err != nil {
		return fmt.Errorf("failed to read %s: %w", pyprojectPath, err)
	}

	re := regexp.MustCompile(`(?m)^version\s*=\s*"[^"]*"`)
	if !re.Match(data) {
		return fmt.Errorf("no version field found in %s", pyprojectPath)
	}

	updated := re.ReplaceAll(data, []byte(fmt.Sprintf(`version = "%s"`, newVersion)))
	if err := os.WriteFile(pyprojectPath, updated, 0o644); err != nil {
		return fmt.Errorf("failed to write %s: %w", pyprojectPath, err)
	}
	return nil
}

// BundleSdkPy builds the Python distribution wheel and source tarball,
// and stages the artifacts in sdkpy/dist and monorepo dist/sdkpy/.
func BundleSdkPy(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	pyVer := strings.TrimPrefix(version, "v")
	if isEdge {
		pyVer = "0.0.0.dev0"
	}

	pyprojectPath := filepath.Join(repoDir, "sdkpy", "pyproject.toml")
	must.Must(SetPyprojectVersion(pyprojectPath, pyVer))

	stageDir := must.Must1(os.MkdirTemp("", "i6sdkpy-build-*"))
	defer os.RemoveAll(stageDir)

	// Verify python -m build is available
	checkBuild := execz.Cmd("python", "-m", "build", "--version").Capture().Run()
	if !checkBuild.IsSuccess() {
		panic(fmt.Errorf("python module 'build' is required for bundling sdkpy. Please install with: pip install build"))
	}

	// Build wheel and sdist into stageDir
	r.Push(r.Command("id:bundle-sdkpy", "python", "-m", "build", "sdkpy", "-o", stageDir).WithDir(repoDir)).MustWait()

	// Stage into sdkpy/dist
	sdkpyDist := filepath.Join(repoDir, "sdkpy", "dist")
	_ = os.RemoveAll(sdkpyDist)
	must.Must(os.MkdirAll(sdkpyDist, 0o755))
	must.Must(copyDirFiles(stageDir, sdkpyDist))

	// Find the built wheel and tarball
	entries := must.Must1(os.ReadDir(stageDir))
	var whlName, tarName string
	for _, e := range entries {
		if strings.HasSuffix(e.Name(), ".whl") {
			whlName = e.Name()
		} else if strings.HasSuffix(e.Name(), ".tar.gz") {
			tarName = e.Name()
		}
	}
	if whlName == "" || tarName == "" {
		panic(fmt.Errorf("expected .whl and .tar.gz in %s, found %v", stageDir, entries))
	}

	whlStagePath := filepath.Join(stageDir, whlName)
	tarStagePath := filepath.Join(stageDir, tarName)

	if isEdge {
		edgeDir := filepath.Join(repoDir, "dist", "sdkpy", "edge")
		_ = os.RemoveAll(edgeDir)
		must.Must(os.MkdirAll(edgeDir, 0o755))
		must.Must(copyDirFiles(stageDir, edgeDir))
		must.Must(copyFile(whlStagePath, filepath.Join(edgeDir, "i6sdkpy-edge-py3-none-any.whl")))
		must.Must(copyFile(tarStagePath, filepath.Join(edgeDir, "i6sdkpy-edge.tar.gz")))
	} else {
		tagDir := filepath.Join(repoDir, "dist", "sdkpy", version)
		latestDir := filepath.Join(repoDir, "dist", "sdkpy", "latest")
		_ = os.RemoveAll(tagDir)
		_ = os.RemoveAll(latestDir)
		must.Must(os.MkdirAll(tagDir, 0o755))
		must.Must(os.MkdirAll(latestDir, 0o755))

		must.Must(copyDirFiles(stageDir, tagDir))
		must.Must(copyDirFiles(stageDir, latestDir))

		must.Must(copyFile(whlStagePath, filepath.Join(latestDir, "i6sdkpy-latest-py3-none-any.whl")))
		must.Must(copyFile(tarStagePath, filepath.Join(latestDir, "i6sdkpy-latest.tar.gz")))
	}
}
