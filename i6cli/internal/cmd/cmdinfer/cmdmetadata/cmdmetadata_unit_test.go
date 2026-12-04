package cmdmetadata_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelmetadata"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdmetadata"
	"github.com/stretchr/testify/require"
)

func TestUnitInferMetadata(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/api/model/metadata/relevance-fashion-fbt/v1" {
			_ = json.NewEncoder(w).Encode(map[string]any{
				"inputs": []tfzapimodelmetadata.TensorDetail{
					{
						Name:  "candidate_skus",
						Index: 0,
						Shape: []int{1, 100},
						DType: "DT_INT64",
					},
				},
				"outputs": []tfzapimodelmetadata.TensorDetail{
					{
						Name:  "scores",
						Index: 0,
						Shape: []int{1, 100},
						DType: "DT_FLOAT",
					},
				},
			})
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Renders model tensor metadata in table format", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "meta-test-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			TfinferUrl: srv.URL,
		}, ctx))

		cmd := cmdmetadata.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "--version", "v1", "relevance-fashion-fbt"})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "INPUT")
		require.Contains(t, out, "candidate_skus")
		require.Contains(t, out, "OUTPUT")
		require.Contains(t, out, "scores")
		require.Contains(t, out, "DT_FLOAT")
	})

	t.Run("Fails when version is omitted", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "meta-test-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			TfinferUrl: srv.URL,
		}, ctx))

		cmd := cmdmetadata.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--profile", profile, "relevance-fashion-fbt"})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "version")
	})
}
