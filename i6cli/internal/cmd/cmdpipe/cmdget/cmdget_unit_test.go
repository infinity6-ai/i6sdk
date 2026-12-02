package cmdget_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdget"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez"
	"github.com/stretchr/testify/require"
)

func TestUnitPipeGet(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/pipe/dataset/ds-test/id/pipe-101" {
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(map[string]any{
				"pipeline": &pipez.Pipeline{
					Id:             "pipe-101",
					Name:           "relevance-fashion-batch-ingest",
					ConcurrentId:   "concurrent-1",
					SolutionDomain: solutiondomain.MustParseString("relevance_fashion"),
					Dataset:        "ds-test",
					States: []*pipez.PipeState{
						{
							Status:    "started",
							CreatedAt: "2026-11-28T12:00:00Z",
						},
						{
							Status:    "completed",
							CreatedAt: "2026-11-28T12:05:00Z",
						},
					},
				},
			})
			return
		}
		if r.URL.Path == "/api/pipe/dataset/ds-test/id/pipe-999" {
			w.Header().Set("X-I6-Error", "true")
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusNotFound)
			_ = json.NewEncoder(w).Encode(map[string]any{
				"code":  404,
				"name":  "NotFound",
				"cause": "pipeline pipe-999 not found",
			})
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Renders pipeline details and states in table format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-get-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdget.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "pipe-101"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "pipe-101")
		require.Contains(t, out, "relevance-fashion-batch-ingest")
		require.Contains(t, out, "completed")
		require.Contains(t, out, "Total States")
		require.Contains(t, out, "2")
	})

	t.Run("Fails with not found for non-existent pipeline", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-get-404"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdget.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "pipe-999"})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "404")
	})
}
