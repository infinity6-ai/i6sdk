package ghpages

import (
	"os"
	"path/filepath"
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
