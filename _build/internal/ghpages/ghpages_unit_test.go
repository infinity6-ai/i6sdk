package ghpages

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/stretchr/testify/require"
)

func repoRoot(t *testing.T) string {
	t.Helper()
	root, err := filepath.Abs("../../..")
	require.NoError(t, err)
	return root
}

func TestUnitGhPagesFormatSize(t *testing.T) {
	type testScenario struct {
		bytes int64
		want  string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := FormatSize(s.bytes)
		require.Equal(t, s.want, got)
	}

	t.Run("Formats small bytes", func(t *testing.T) {
		check(t, testScenario{bytes: 512, want: "512 B"})
	})

	t.Run("Formats kilobytes", func(t *testing.T) {
		check(t, testScenario{bytes: 2048, want: "2.0 KB"})
	})

	t.Run("Formats megabytes", func(t *testing.T) {
		check(t, testScenario{bytes: 5 * 1024 * 1024, want: "5.0 MB"})
	})
}

func TestUnitGhPagesGenerateIndexes(t *testing.T) {
	root := repoRoot(t)
	stagingDir := t.TempDir()

	// Create test structure under staging/release
	releaseDir := filepath.Join(stagingDir, "release")
	sdkwebDir := filepath.Join(releaseDir, "sdkweb", "v0.0.49")
	require.NoError(t, os.MkdirAll(sdkwebDir, 0o755))

	artifactPath := filepath.Join(sdkwebDir, "i6sdkweb.tar.gz")
	require.NoError(t, os.WriteFile(artifactPath, []byte("tarball contents"), 0o644))

	err := GenerateIndexes(stagingDir, root)
	require.NoError(t, err)

	// Check root index.html exists and contains landing title
	rootIndex := filepath.Join(stagingDir, "index.html")
	require.FileExists(t, rootIndex)
	rootContent, err := os.ReadFile(rootIndex)
	require.NoError(t, err)
	require.Contains(t, string(rootContent), "Infinity6 SDK (i6sdk)")

	// Check release/index.html
	releaseIndex := filepath.Join(releaseDir, "index.html")
	require.FileExists(t, releaseIndex)
	releaseContent, err := os.ReadFile(releaseIndex)
	require.NoError(t, err)
	require.Contains(t, string(releaseContent), "sdkweb/")

	// Check leaf directory index.html
	leafIndex := filepath.Join(sdkwebDir, "index.html")
	require.FileExists(t, leafIndex)
	leafContent, err := os.ReadFile(leafIndex)
	require.NoError(t, err)
	require.Contains(t, string(leafContent), "i6sdkweb.tar.gz")
	require.Contains(t, string(leafContent), "16 B")
}

func TestUnitGhPagesCopyDir(t *testing.T) {
	srcDir := t.TempDir()
	dstDir := t.TempDir()

	subDir := filepath.Join(srcDir, "sub")
	require.NoError(t, os.MkdirAll(subDir, 0o755))

	filePath := filepath.Join(subDir, "test.txt")
	require.NoError(t, os.WriteFile(filePath, []byte("hello ghpages"), 0o644))

	err := CopyDir(srcDir, dstDir)
	require.NoError(t, err)

	copiedFile := filepath.Join(dstDir, "sub", "test.txt")
	require.FileExists(t, copiedFile)

	data, err := os.ReadFile(copiedFile)
	require.NoError(t, err)
	require.Equal(t, "hello ghpages", string(data))
}

func TestUnitGhPagesPublish(t *testing.T) {
	type testScenario struct {
		name string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		// 1. Setup a bare origin repo
		remoteDir := t.TempDir()
		require.NoError(t, exec.Command("git", "init", "--bare", remoteDir).Run())

		// 2. Clone it to seed an initial multi-commit gh-pages branch with legacy artifacts
		seedDir := t.TempDir()
		require.NoError(t, exec.Command("git", "clone", remoteDir, seedDir).Run())
		require.NoError(t, exec.Command("git", "-C", seedDir, "config", "user.name", "test").Run())
		require.NoError(t, exec.Command("git", "-C", seedDir, "config", "user.email", "test@test.local").Run())
		require.NoError(t, exec.Command("git", "-C", seedDir, "checkout", "-b", "gh-pages").Run())

		// Create legacy i6, sdkweb, and sdkpy version folders and stale file in seed
		legacyI6 := filepath.Join(seedDir, "release", "i6", "v0.0.49")
		require.NoError(t, os.MkdirAll(legacyI6, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(legacyI6, "binary.tar.gz"), []byte("bin"), 0o644))

		legacySdkweb := filepath.Join(seedDir, "release", "sdkweb", "v0.0.48")
		require.NoError(t, os.MkdirAll(legacySdkweb, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(legacySdkweb, "bundle.js"), []byte("js"), 0o644))

		legacySdkdocs := filepath.Join(seedDir, "release", "sdkdocs", "v0.0.48")
		require.NoError(t, os.MkdirAll(legacySdkdocs, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(legacySdkdocs, "index.html"), []byte("old-docs"), 0o644))

		legacySdkpy := filepath.Join(seedDir, "release", "sdkpy", "v0.0.49")
		require.NoError(t, os.MkdirAll(legacySdkpy, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(legacySdkpy, "pkg.whl"), []byte("whl"), 0o644))

		staleSdkpy := filepath.Join(seedDir, "release", "sdkpy", "latest")
		require.NoError(t, os.MkdirAll(staleSdkpy, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(staleSdkpy, "old-0.0.48.whl"), []byte("whl"), 0o644))

		require.NoError(t, exec.Command("git", "-C", seedDir, "add", "-A").Run())
		require.NoError(t, exec.Command("git", "-C", seedDir, "commit", "-m", "first commit").Run())

		// Add second commit to test history truncation
		require.NoError(t, os.WriteFile(filepath.Join(seedDir, "dummy.txt"), []byte("dummy"), 0o644))
		require.NoError(t, exec.Command("git", "-C", seedDir, "add", "-A").Run())
		require.NoError(t, exec.Command("git", "-C", seedDir, "commit", "-m", "second commit").Run())
		require.NoError(t, exec.Command("git", "-C", seedDir, "push", "origin", "gh-pages").Run())

		// 3. Prepare workspace with new sdkweb dist artifacts only
		workDir := t.TempDir()
		require.NoError(t, exec.Command("git", "init", workDir).Run())
		require.NoError(t, exec.Command("git", "-C", workDir, "config", "user.name", "test").Run())
		require.NoError(t, exec.Command("git", "-C", workDir, "config", "user.email", "test@test.local").Run())
		require.NoError(t, exec.Command("git", "-C", workDir, "remote", "add", "origin", remoteDir).Run())

		distDir := filepath.Join(workDir, "dist")
		newSdkwebLatest := filepath.Join(distDir, "sdkweb", "latest")
		require.NoError(t, os.MkdirAll(newSdkwebLatest, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(newSdkwebLatest, "bundle.js"), []byte("newweb"), 0o644))

		newSdkdocsLatest := filepath.Join(distDir, "sdkdocs", "latest")
		require.NoError(t, os.MkdirAll(newSdkdocsLatest, 0o755))
		require.NoError(t, os.WriteFile(filepath.Join(newSdkdocsLatest, "index.html"), []byte("<html>SdkDocs Content</html>"), 0o644))
		require.NoError(t, os.WriteFile(filepath.Join(newSdkdocsLatest, "i6sdkdocs-latest.tar.gz"), []byte("tarball"), 0o644))

		opts := Options{
			RootDir:   workDir,
			DistDir:   distDir,
			RemoteURL: remoteDir,
			Version:   "v0.0.50",
			Channels:  []string{"latest"},
		}

		err := Publish(opts)
		require.NoError(t, err)

		// 4. Verify in remoteDir by checking out gh-pages into inspectDir
		inspectDir := t.TempDir()
		require.NoError(t, exec.Command("git", "clone", "-b", "gh-pages", remoteDir, inspectDir).Run())

		// Verify release/i6 and release/sdkpy are completely purged from gh-pages
		require.NoDirExists(t, filepath.Join(inspectDir, "release", "i6"))
		require.NoDirExists(t, filepath.Join(inspectDir, "release", "sdkpy"))

		// Verify legacy sdkweb and sdkdocs version folders were pruned
		require.NoDirExists(t, filepath.Join(inspectDir, "release", "sdkweb", "v0.0.48"))
		require.NoDirExists(t, filepath.Join(inspectDir, "release", "sdkdocs", "v0.0.48"))

		// Verify sdkweb latest exists and has no tar.gz
		require.FileExists(t, filepath.Join(inspectDir, "release", "sdkweb", "latest", "bundle.js"))
		require.NoFileExists(t, filepath.Join(inspectDir, "release", "sdkweb", "latest", "i6sdkweb-latest.tar.gz"))

		// Verify sdkdocs latest exists in release and has no tar.gz, and index.html was NOT overwritten
		require.FileExists(t, filepath.Join(inspectDir, "release", "sdkdocs", "latest", "index.html"))
		require.NoFileExists(t, filepath.Join(inspectDir, "release", "sdkdocs", "latest", "i6sdkdocs-latest.tar.gz"))
		docsContent, err := os.ReadFile(filepath.Join(inspectDir, "release", "sdkdocs", "latest", "index.html"))
		require.NoError(t, err)
		require.Equal(t, "<html>SdkDocs Content</html>", string(docsContent))

		// Verify root /sdkdocs was staged with backwards-compatible redirect
		require.FileExists(t, filepath.Join(inspectDir, "sdkdocs", "index.html"))
		rootDocsContent, err := os.ReadFile(filepath.Join(inspectDir, "sdkdocs", "index.html"))
		require.NoError(t, err)
		require.Contains(t, string(rootDocsContent), `url=/release/sdkdocs/latest/`)

		// Verify single 0-parent commit
		countOut, err := exec.Command("git", "-C", inspectDir, "rev-list", "--count", "HEAD").Output()
		require.NoError(t, err)
		require.Equal(t, "1\n", string(countOut))

		parentsOut, err := exec.Command("git", "-C", inspectDir, "log", "-1", "--format=%P").Output()
		require.NoError(t, err)
		require.Empty(t, strings.TrimSpace(string(parentsOut)), "commit must have zero parents")
	}

	t.Run("Publish creates 0-parent orphan commit and purges legacy and stale files", func(t *testing.T) {
		check(t, testScenario{name: "orphan-publish"})
	})
}
