package cmddo_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/cmddo"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/updateengine"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/stretchr/testify/require"
)

func TestUnitUpdateDo(t *testing.T) {
	t.Run("Exits early when already at current version without force", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/latest/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: version.Version(),
					Targets: map[string]updateengine.TargetAsset{},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		cmd := cmddo.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)
	})

	t.Run("Returns error when platform target is not in manifest", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/latest/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: "v9.9.9",
					Targets: map[string]updateengine.TargetAsset{
						"non-existent-platform": {Archive: "i6.tar.gz"},
					},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		cmd := cmddo.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.Error(t, err)
		require.Contains(t, err.Error(), "no release artifact available for platform")
	})
}
