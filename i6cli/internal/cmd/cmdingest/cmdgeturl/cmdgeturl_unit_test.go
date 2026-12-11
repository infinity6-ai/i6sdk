package cmdgeturl_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest/cmdgeturl"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdGetUrl(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "POST" && r.URL.Path == "/api/ingest/dataset/ds-geturl-test/get-url" {
			w.Header().Set("Content-Type", "application/json")
			resp := &ingestzapigeturl.RespPayload{
				IngestId: "ing_url_test_456",
				Uploads: []string{
					"https://storage.googleapis.com/test-bucket/put/1",
					"https://storage.googleapis.com/test-bucket/put/2",
				},
			}
			_ = json.NewEncoder(w).Encode(resp)
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Generates signed PUT upload URLs", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "geturl-test"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-geturl-test",
		}, ctx))

		cmd := cmdgeturl.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-catalog",
			"--profile", profile,
			"--data-format", "jsonlgz",
			"--amount", "2",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "ing_url_test_456")
		require.Contains(t, out, "https://storage.googleapis.com/test-bucket/put/1")
		require.Contains(t, out, "https://storage.googleapis.com/test-bucket/put/2")
	})

	t.Run("Fails when --data-format is omitted", func(t *testing.T) {
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())
		profile := "geturl-no-fmt"

		cmd := cmdgeturl.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"relevance-fashion-catalog",
			"--profile", profile,
			"--amount", "1",
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), `required flag(s) "data-format" not set`)
	})
}
