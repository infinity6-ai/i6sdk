package cmdstart_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdstart"
	"github.com/stretchr/testify/require"
)

func TestUnitPipeStart(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/api/pipe/dataset/ds-test/start/relevance_fashion/relevance-fashion-batch-ingest" {
			_ = json.NewEncoder(w).Encode(map[string]any{
				"id": "pipe-run-batch-999",
			})
			return
		}
		if r.URL.Path == "/api/pipe/dataset/ds-test/start/relevance_fashion/relevance-fashion-main" {
			_ = json.NewEncoder(w).Encode(map[string]any{
				"id": "pipe-run-main-888",
			})
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Start batch-ingest triggers pipeline and writes ID to file", func(t *testing.T) {
		tmpDir := t.TempDir()
		outFile := filepath.Join(tmpDir, "pipe_id.txt")

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-start-batch-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdstart.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"batch-ingest",
			"--profile", profile,
			"--table", "relevance-fashion-catalog",
			"--ingest-id", "20261128T120000Z",
			"--pipe-id-out", outFile,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "pipe-run-batch-999")
		require.Contains(t, out, "batch-ingest")

		content, err := os.ReadFile(outFile)
		require.NoError(t, err)
		require.Equal(t, "pipe-run-batch-999\n", string(content))
	})

	t.Run("Start main triggers pipeline and emits raw ID to stdout", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-start-main-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdstart.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"main",
			"--profile", profile,
			"--pipe-id-out", "-",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Equal(t, "pipe-run-main-888\n", out)
	})
}
