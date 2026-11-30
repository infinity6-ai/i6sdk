package cmdsummary_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest/cmdsummary"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdSummary(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "GET" && r.URL.Path == "/api/ds/dataset/ds-summary-test/results/last-batch-summary" {
			w.Header().Set("Content-Type", "application/json")
			resp := map[string]any{
				"data": map[string]any{
					"row_count":   1500,
					"ingested_at": "2026-11-28T18:00:00Z",
					"column_summaries": []map[string]any{
						{
							"column_name":    "sku_id",
							"distinct_count": 1500,
							"null_count":     0,
						},
						{
							"column_name":    "category",
							"distinct_count": 42,
							"null_count":     5,
						},
					},
				},
			}
			_ = json.NewEncoder(w).Encode(resp)
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Displays batch ingestion summary", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "summary-test"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-summary-test",
		}, ctx))

		cmd := cmdsummary.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-catalog",
			"--profile", profile,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "sku_id")
		require.Contains(t, out, "1500")
		require.Contains(t, out, "category")
		require.Contains(t, out, "42")
	})
}
