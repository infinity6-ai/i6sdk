package cache_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/i6sdk/sdkgo/cache"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/stretchr/testify/require"
)

func TestUnitCacheWipe(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		name       string
		createFile bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		tmpDir := t.TempDir()
		rootUrl, err := urlz.Parse("file://" + filepath.Clean(tmpDir))
		require.NoError(t, err)

		fs, err := downloader.NewFs(rootUrl)
		require.NoError(t, err)

		dl, err := downloader.NewDownloader(fs, nil)
		require.NoError(t, err)

		client := cache.New(cache.Options{
			Downloader: dl,
		})

		require.Equal(t, filepath.Clean(tmpDir), client.Path())
		require.Equal(t, rootUrl.String(), client.BaseUrl().String())

		if s.createFile {
			testFile := filepath.Join(tmpDir, "sample.txt")
			err = os.WriteFile(testFile, []byte("data"), 0644)
			require.NoError(t, err)
			require.FileExists(t, testFile)
		}

		err = client.Wipe(ctx)
		require.NoError(t, err)

		if s.createFile {
			require.NoFileExists(t, filepath.Join(tmpDir, "sample.txt"))
		}
	}

	t.Run("Wipes populated cache directory cleanly", func(t *testing.T) {
		check(t, testScenario{
			name:       "populated",
			createFile: true,
		})
	})

	t.Run("Wipes empty cache directory without error", func(t *testing.T) {
		check(t, testScenario{
			name:       "empty",
			createFile: false,
		})
	})

	t.Run("Nil downloader does not error on Wipe", func(t *testing.T) {
		emptyClient := cache.New(cache.Options{})
		err := emptyClient.Wipe(ctx)
		require.NoError(t, err)
		require.Empty(t, emptyClient.Path())
		require.Nil(t, emptyClient.BaseUrl())
	})
}
