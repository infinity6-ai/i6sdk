package cmdlist_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdlist"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez"
	"github.com/stretchr/testify/require"
)

func TestUnitPipeList(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/pipe/dataset/ds-test/list" {
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(map[string]any{
				"pipelines": []*pipez.Pipeline{
					{
						Id:             "pipe-101",
						Name:           "relevance-fashion-batch-ingest",
						ConcurrentId:   "concurrent-1",
						SolutionDomain: solutiondomain.RelevanceFashion,
						Dataset:        "ds-test",
						States: []*pipez.PipeState{
							{
								Status:    "running",
								CreatedAt: "2026-11-28T12:00:00Z",
							},
						},
					},
					{
						Id:             "pipe-102",
						Name:           "relevance-fashion-main",
						ConcurrentId:   "concurrent-2",
						SolutionDomain: solutiondomain.RelevanceFashion,
						Dataset:        "ds-test",
						States: []*pipez.PipeState{
							{
								Status:    "completed",
								CreatedAt: "2026-11-28T13:00:00Z",
							},
						},
					},
				},
				"cursor": "cursor-next",
			})
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Renders pipeline list in table format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-list-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdlist.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "pipe-101")
		require.Contains(t, out, "pipe-102")
		require.Contains(t, out, "relevance-fashion-batch-ingest")
		require.Contains(t, out, "running")
		require.Contains(t, out, "completed")
	})

	t.Run("Emits raw IDs in quiet format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-quiet-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdlist.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--format", "quiet"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Equal(t, "pipe-101\npipe-102\n", out)
	})

	t.Run("Passes solution-domain when provided", func(t *testing.T) {
		receivedSolutionDomain := ""
		querySrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/api/pipe/dataset/ds-test/list" {
				receivedSolutionDomain = r.URL.Query().Get("solution_domain")
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(map[string]any{
					"pipelines": []*pipez.Pipeline{},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer querySrv.Close()

		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-soldomain-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       querySrv.URL,
			DecsuiteUrl:    querySrv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdlist.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--solution-domain", "relevance_fashion"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)
		require.Equal(t, "relevance_fashion", receivedSolutionDomain)
	})
}
