package cmdscheduler_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/apipipez/pipe/schedulerlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe/cmdscheduler"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/stretchr/testify/require"
)

func TestUnitPipeSchedulerList(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/pipe/dataset/ds-test/scheduler/list" {
			w.Header().Set("Content-Type", "application/json")
			resp := &schedulerlist.RespPayload{
				Schedulers: []schedulerlist.Scheduler{
					{
						Dataset:        "ds-test",
						SolutionDomain: solutiondomain.RelevanceFashion,
						Pipename:       "relevance-fashion-main",
						Params:         map[string]string{"schedule": "0 0 * * *"},
						Active:         true,
					},
					{
						Dataset:        "ds-test",
						SolutionDomain: solutiondomain.RelevanceFashion,
						Pipename:       "relevance-fashion-batch-ingest",
						Params:         map[string]string{},
						Active:         false,
					},
				},
			}
			_ = json.NewEncoder(w).Encode(resp)
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Renders scheduler list in table format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-sched-list-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdscheduler.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"list", "--profile", profile})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "relevance-fashion-main")
		require.Contains(t, out, "relevance_fashion")
		require.Contains(t, out, "true")
		require.Contains(t, out, "schedule=0 0 * * *")
		require.Contains(t, out, "relevance-fashion-batch-ingest")
		require.Contains(t, out, "false")
	})

	t.Run("Emits pipeline names in quiet format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-sched-quiet-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdscheduler.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"list", "--profile", profile, "--format", "quiet"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Equal(t, "relevance-fashion-main\nrelevance-fashion-batch-ingest\n", out)
	})

	t.Run("Emits valid JSON output", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "pipe-sched-json-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdscheduler.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"list", "--profile", profile, "--format", "json"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		var parsed map[string]any
		require.NoError(t, json.Unmarshal(outBuf.Bytes(), &parsed))
		require.Equal(t, "ds-test", parsed["dataset"])
		scheds, ok := parsed["schedulers"].([]any)
		require.True(t, ok)
		require.Len(t, scheds, 2)
	})
}
