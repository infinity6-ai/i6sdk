package cmdrun_test

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer/cmdrun"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestModelSqliteDb(t *testing.T, dir string) string {
	t.Helper()
	dbPath := filepath.Join(dir, "model.bin")
	db, err := sql.Open("sqlite", dbPath)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)

	_, err = db.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		(
			'relevance-fashion-fbt-input',
			'SELECT json_object("tensors", ?1) AS ret'
		),
		(
			'relevance-fashion-fbt-output',
			'SELECT json_object(
				"results", json_array(
					json_object("sku_id", "sku-rec-1", "rating", 0.95),
					json_object("sku_id", "sku-rec-2", "rating", 0.85)
				)
			) AS ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL'
		)
	`)
	require.NoError(t, err)
	return dbPath
}

func TestUnitInferRun(t *testing.T) {
	tmpDir := t.TempDir()
	dbPath := createTestModelSqliteDb(t, tmpDir)

	storageSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.Contains(r.URL.Path, "model-signed-get") {
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(map[string]any{
				"urls": []any{
					map[string]any{
						"name": "sqlite.bin",
						"url":  "http://" + r.Host + "/sqlite.bin",
					},
				},
			})
			return
		}
		http.ServeFile(w, r, dbPath)
	}))
	defer storageSrv.Close()

	t.Run("Runs 3-step inference pipeline and outputs formatted recommendations", func(t *testing.T) {
		predictSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			if r.URL.Path == "/api/model/dataset/ds-test/relevance-fashion-fbt/v1/predict" {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"outputs": `{"scores": [0.95, 0.85]}`,
				})
				return
			}
			if r.URL.Path == "/api/ds/dataset/ds-test/model-signed-get/relevance-fashion-fbt" {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"urls": []any{
						map[string]any{
							"name": "sqlite.bin",
							"url":  storageSrv.URL,
						},
					},
				})
				return
			}
			if strings.Contains(r.URL.Path, "stream/relevance-fashion-infer-event-fbt") || strings.Contains(r.URL.Path, "stream/relevance-fashion-event") {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"payload": map[string]any{
						"count": 1,
					},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer predictSrv.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "infer-run-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			TfinferUrl:     predictSrv.URL,
			DecsuiteUrl:    predictSrv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdrun.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--partitions", "store_id=1&version=v1",
			"--params-json", `{"skus": [{"sku_id": "sku-in-cart"}]}`,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "INDEX")
		require.Contains(t, out, "RATING")
		require.Contains(t, out, "SKUS")
		require.Contains(t, out, "0.95")
		require.Contains(t, out, "0.85")
	})

	t.Run("Runs inference with external callback after -- and outputs dual envelope JSON", func(t *testing.T) {
		predictSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			if r.URL.Path == "/api/model/dataset/ds-test/relevance-fashion-fbt/v1/predict" {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"outputs": `{"scores": [0.95]}`,
				})
				return
			}
			if r.URL.Path == "/api/ds/dataset/ds-test/model-signed-get/relevance-fashion-fbt" {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"urls": []any{
						map[string]any{
							"name": "sqlite.bin",
							"url":  storageSrv.URL,
						},
					},
				})
				return
			}
			if strings.Contains(r.URL.Path, "stream/relevance-fashion-infer-event-fbt") || strings.Contains(r.URL.Path, "stream/relevance-fashion-event") {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"payload": map[string]any{
						"count": 1,
					},
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer predictSrv.Close()

		scriptPath := filepath.Join(tmpDir, "run_filter.sh")
		scriptContent := `#!/bin/sh
OUTPUT="$2"
echo '{"selected": ["sku-filter-hit"], "status": "filtered"}' > "$OUTPUT"
`
		require.NoError(t, os.WriteFile(scriptPath, []byte(scriptContent), 0o755))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "infer-cb-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			TfinferUrl:     predictSrv.URL,
			DecsuiteUrl:    predictSrv.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdrun.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--partitions", "store_id=1&version=v1",
			"--params-json", `{"skus": [{"sku_id": "sku-in-cart"}]}`,
			"--",
			"/bin/sh",
			scriptPath,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"sku-filter-hit"`)
		require.Contains(t, out, `"pre_select":`)
		require.Contains(t, out, `"post_select":`)
		require.Contains(t, out, `"rec_id":`)
	})

	t.Run("Fails when version partition is missing", func(t *testing.T) {
		tmpDir := t.TempDir()
		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "infer-err-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    storageSrv.URL,
			DefaultDataset: "dectest",
		}, ctx))

		cmd := cmdrun.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--partitions", "store_id=1",
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), `partitions['version'] is required`)
	})
}
