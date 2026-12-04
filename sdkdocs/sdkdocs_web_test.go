package main_test

import (
	"context"
	"os"
	"path/filepath"
	"sort"
	"testing"
	"time"

	"github.com/infinity6-ai/gox/brwjsz/brwjsz"
	"github.com/infinity6-ai/gox/brwjsz/brwqunit"
	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/stretchr/testify/require"
)

func findSdkDocsDir(startDir string) string {
	dir := startDir
	for {
		if _, err := os.Stat(filepath.Join(dir, "package.json")); err == nil {
			return dir
		}
		if _, err := os.Stat(filepath.Join(dir, "go.mod")); err == nil {
			if _, err := os.Stat(filepath.Join(dir, "stzfiles")); err == nil {
				return dir
			}
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return startDir
		}
		dir = parent
	}
}

func TestWebSdkDocs(t *testing.T) {
	// docs-test.js loads Monaco from the CDN, so the browser needs more than the sample tests.
	ctx, cancel := context.WithTimeout(t.Context(), 60*time.Second)
	defer cancel()

	cwd, err := os.Getwd()
	require.NoError(t, err)

	docsDir := findSdkDocsDir(cwd)
	// staticz looks for a local stzfiles/stzfiles.txt above the working dir. From sdkdocs it finds the
	// "sdkdocs" one, fails the name check for brwjsz's own pack, and the browser controller page 404s.
	// Running from an empty dir makes brwjsz serve its embedded files.
	t.Chdir(t.TempDir())

	opts := brwjsz.Options{
		// Served like the real server: stzfiles at /sdkdocs/, so the pages' /sdkdocs/... links resolve.
		Site: &brwjsz.Site{
			Disk: pathz.MustParse(filepath.Join(docsDir, "stzfiles")),
			Path: "/sdkdocs/*",
		},
	}
	opts.Chrome("", true, "")

	b := brwjsz.New(ctx, opts)
	defer b.Close()

	err = b.Start(ctx)
	require.NoError(t, err)

	client := b.Client()

	files, err := filepath.Glob(filepath.Join(docsDir, "stzfiles", "test", "*-test.js"))
	require.NoError(t, err)
	require.NotEmpty(t, files, "no test files found matching stzfiles/test/*-test.js")

	sort.Strings(files)

	for _, file := range files {
		fileName := filepath.Base(file)
		testUrl := "/sdkdocs/test/" + fileName
		t.Run(fileName, func(t *testing.T) {
			brwqunit.TestWithOptions(t, client, brwqunit.Options{
				TestUrls: []string{testUrl},
			})
		})
	}
}
