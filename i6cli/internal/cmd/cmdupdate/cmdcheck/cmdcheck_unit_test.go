package cmdcheck_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/cmdcheck"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/updateengine"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/stretchr/testify/require"
)

func TestUnitUpdateCheck(t *testing.T) {
	t.Run("Reports update available when remote is newer", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/latest/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: "v9.9.9",
					Commit:  "test1234",
					Date:    "2026-11-30T12:00:00Z",
					Targets: map[string]updateengine.TargetAsset{},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		cmd := cmdcheck.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "update available")
		require.Contains(t, out, "v9.9.9")
		require.Contains(t, out, version.Version())
	})

	t.Run("Reports up to date when remote matches current", func(t *testing.T) {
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

		cmd := cmdcheck.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "up to date")
	})

	t.Run("Emits structured JSON output with --format json", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/edge/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: "v0.0.999-edge.555",
					Targets: map[string]updateengine.TargetAsset{},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		cmd := cmdcheck.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--target-version", "edge", "--format", "json"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		var res map[string]any
		require.NoError(t, json.Unmarshal(outBuf.Bytes(), &res))
		require.Equal(t, "edge", res["channel"])
		require.Equal(t, "v0.0.999-edge.555", res["remote_version"])
		require.Equal(t, true, res["update_available"])
	})

	t.Run("Reports update available when updating from older edge build to newer edge build", func(t *testing.T) {
		defer version.SetCustomVersion("")
		version.SetCustomVersion("v0.0.55-edge.1111111")

		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/edge/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: "v0.0.55-edge.2222222",
					Commit:  "2222222",
					Targets: map[string]updateengine.TargetAsset{},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		cmd := cmdcheck.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--target-version", "edge", "--format", "json"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		var res map[string]any
		require.NoError(t, json.Unmarshal(outBuf.Bytes(), &res))
		require.Equal(t, "edge", res["channel"])
		require.Equal(t, "v0.0.55-edge.2222222", res["remote_version"])
		require.Equal(t, true, res["update_available"])
	})

	t.Run("Reports up to date when local edge build matches remote edge build", func(t *testing.T) {
		defer version.SetCustomVersion("")
		version.SetCustomVersion("v0.0.55-edge.1111111")

		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/edge/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: "v0.0.55-edge.1111111",
					Commit:  "1111111",
					Targets: map[string]updateengine.TargetAsset{},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		cmd := cmdcheck.New(t.Context())
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{"--target-version", "edge", "--format", "json"})

		err := cmd.ExecuteContext(t.Context())
		require.NoError(t, err)

		var res map[string]any
		require.NoError(t, json.Unmarshal(outBuf.Bytes(), &res))
		require.Equal(t, "edge", res["channel"])
		require.Equal(t, "v0.0.55-edge.1111111", res["remote_version"])
		require.Equal(t, false, res["update_available"])
	})
}
