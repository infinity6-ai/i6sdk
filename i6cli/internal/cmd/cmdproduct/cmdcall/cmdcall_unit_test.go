package cmdcall_test

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmdcall"
	"github.com/stretchr/testify/require"
	_ "modernc.org/sqlite"
)

func createTestSqliteDb(t *testing.T, dir string) string {
	t.Helper()
	dbPath := filepath.Join(dir, "bundle.bin")
	db, err := sql.Open("sqlite", dbPath)
	require.NoError(t, err)
	defer db.Close()

	_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
	require.NoError(t, err)

	_, err = db.Exec(`
		INSERT INTO namedqueries (name, query) VALUES 
		(
			'relevance-fashion-dash-funnel', 
			'SELECT json_object("results", json_object("rows", json_array())) AS ret'
		),
		('relevance-fashion-fbt-input', 'SELECT json_object("tensors", json_array()) AS ret'),
		('relevance-fashion-fbt-output', 'SELECT json_object("results", json_array(json_object("rating", 0.99, "skus", json_array(json_object("sku_id", "dynamic-sku"))))) AS ret')
	`)
	require.NoError(t, err)
	return dbPath
}

func TestUnitFuncsCall(t *testing.T) {
	t.Run("Executes client_query dynamically with default json format", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := createTestSqliteDb(t, tmpDir)

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet {
				http.ServeFile(w, r, dbPath)
				return
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/signed-url") || strings.Contains(r.URL.Path, "/model-signed-get") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "funcs-run-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    tsDecsuite.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-dash-funnel",
			"--profile", profile,
			"--partitions", "store_id=1",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"results": {`)
		require.Contains(t, out, `"rows": []`)
	})

	t.Run("Executes client_query with explicit table format", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := createTestSqliteDb(t, tmpDir)

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet {
				http.ServeFile(w, r, dbPath)
				return
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/signed-url") || strings.Contains(r.URL.Path, "/model-signed-get") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "funcs-table-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    tsDecsuite.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-dash-funnel",
			"--profile", profile,
			"--partitions", "store_id=1",
			"--format", "table",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, "success")
		require.Contains(t, out, "Execution completed (use --format json for full output)")
	})

	t.Run("Executes client_infer dynamically", func(t *testing.T) {
		tmpDir := t.TempDir()

		// For client_infer, we mock the tfinfer predict endpoint.
		// Wait, client_infer also requires downloading the SQLite bundle for candidates and hydration!
		dbPath := filepath.Join(tmpDir, "model.bin")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)
		_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
		require.NoError(t, err)
		_, err = db.Exec(`
			INSERT INTO namedqueries (name, query) VALUES 
			('relevance-fashion-fbt-input', 'SELECT json_object("tensors", json_array()) AS ret'),
			('relevance-fashion-fbt-output', 'SELECT json_object("results", json_array(json_object("rating", 0.99, "skus", json_array(json_object("sku_id", "dynamic-sku"))))) AS ret')
		`)
		require.NoError(t, err)
		db.Close()

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet {
				http.ServeFile(w, r, dbPath)
				return
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/signed-url") || strings.Contains(r.URL.Path, "/model-signed-get") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		tsTfinfer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			if strings.HasSuffix(r.URL.Path, "/predict") {
				// We expect to read some JSON but for mock we just return fixed scores
				_ = json.NewEncoder(w).Encode(map[string]any{
					"outputs": `{"scores": [0.99]}`,
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer tsTfinfer.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "funcs-run-infer-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    tsDecsuite.URL,
			TfinferUrl:     tsTfinfer.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--partitions", "store_id=1",
			"--input-json", `{"skus": []}`,
			"--format", "json",
		})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"sku_id": "dynamic-sku"`)
		require.True(t, strings.Contains(out, `"score": 0.99`) || strings.Contains(out, `"rating": 0.99`))
		require.Contains(t, out, `"rec_id":`)
	})

	t.Run("Executes client_infer with external callback after --", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "model.bin")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)
		_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
		require.NoError(t, err)
		_, err = db.Exec(`
			INSERT INTO namedqueries (name, query) VALUES 
			('relevance-fashion-fbt-input', 'SELECT json_object("tensors", json_array()) AS ret'),
			('relevance-fashion-fbt-output', 'SELECT json_object("results", json_array(json_object("rating", 0.99, "skus", json_array(json_object("sku_id", "cb-sku-100"))))) AS ret')
		`)
		require.NoError(t, err)
		db.Close()

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet {
				http.ServeFile(w, r, dbPath)
				return
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/signed-url") || strings.Contains(r.URL.Path, "/model-signed-get") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		tsTfinfer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			if strings.HasSuffix(r.URL.Path, "/predict") {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"outputs": `{"scores": [0.99]}`,
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer tsTfinfer.Close()

		// Create a mock script that writes selected_sku_ids to the second arg ($2)
		scriptPath := filepath.Join(tmpDir, "filter.sh")
		scriptContent := `#!/bin/sh
OUTPUT="$2"
echo '{"selected_sku_ids": ["selected-by-external-script"], "enrich": {"custom_tag": "vip"}}' > "$OUTPUT"
`
		require.NoError(t, os.WriteFile(scriptPath, []byte(scriptContent), 0o755))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "funcs-callback-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    tsDecsuite.URL,
			TfinferUrl:     tsTfinfer.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--partitions", "store_id=1",
			"--input-json", `{"skus": []}`,
			"--format", "json",
			"--",
			"/bin/sh",
			scriptPath,
		})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"selected-by-external-script"`)
		require.Contains(t, out, `"custom_tag": "vip"`)
		require.Contains(t, out, `"rec_id":`)
	})

	t.Run("Executes client_infer with --req-json composite object", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := createTestSqliteDb(t, tmpDir)

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet {
				http.ServeFile(w, r, dbPath)
				return
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/signed-url") || strings.Contains(r.URL.Path, "/model-signed-get") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		tsTfinfer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			if strings.HasSuffix(r.URL.Path, "/predict") {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"outputs": `{"scores": [0.99]}`,
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer tsTfinfer.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "funcs-reqjson-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    tsDecsuite.URL,
			TfinferUrl:     tsTfinfer.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--req-json", `{"input": {"dataset": "ds-test", "skus": []}, "partitions": {"store_id": "1"}}`,
			"--format", "json",
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"sku_id": "dynamic-sku"`)
	})

	t.Run("Fails when --req-json is used with other request flags", func(t *testing.T) {
		cmd := cmdcall.New(t.Context())
		cmd.PersistentFlags().String("profile", "", "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--req-json", `{"input": {}}`,
			"--input-json", `{"skus": []}`,
		})

		err := cmd.ExecuteContext(t.Context())
		require.Error(t, err)
		require.Contains(t, err.Error(), "mutually exclusive")
	})

	t.Run("Executes client_infer with --params flag directly and emits v2 table telemetry", func(t *testing.T) {
		tmpDir := t.TempDir()
		dbPath := filepath.Join(tmpDir, "model.bin")
		db, err := sql.Open("sqlite", dbPath)
		require.NoError(t, err)
		_, err = db.Exec("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT NOT NULL)")
		require.NoError(t, err)
		_, err = db.Exec(`
			INSERT INTO namedqueries (name, query) VALUES 
			('relevance-fashion-fbt-input', 'SELECT json_object("tensors", json_array()) AS ret'),
			('relevance-fashion-fbt-output', 'SELECT json_object("results", json_array(json_object("rating", 0.99, "skus", json_array(json_object("sku_id", "v2-params-sku"))))) AS ret')
		`)
		require.NoError(t, err)
		db.Close()

		tsStorage := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet {
				http.ServeFile(w, r, dbPath)
				return
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer tsStorage.Close()

		var capturedTelemetry []byte
		tsDecsuite := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			if strings.Contains(r.URL.Path, "/signed-url") || strings.Contains(r.URL.Path, "/model-signed-get") {
				_, _ = w.Write([]byte(fmt.Sprintf(`{"urls":[{"name":"sqlite.bin","url":%q}]}`, tsStorage.URL)))
			} else if strings.Contains(r.URL.Path, "/stream/relevance-fashion-infer-event-fbt") {
				body, _ := io.ReadAll(r.Body)
				capturedTelemetry = body
				_, _ = w.Write([]byte(`{"payload":{"count":1}}`))
			} else {
				_, _ = w.Write([]byte(`{}`))
			}
		}))
		defer tsDecsuite.Close()

		tsTfinfer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			if strings.HasSuffix(r.URL.Path, "/predict") {
				_ = json.NewEncoder(w).Encode(map[string]any{
					"outputs": `{"scores": [0.99]}`,
				})
				return
			}
			http.NotFound(w, r)
		}))
		defer tsTfinfer.Close()

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "funcs-run-params-profile"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			DecsuiteUrl:    tsDecsuite.URL,
			TfinferUrl:     tsTfinfer.URL,
			DefaultDataset: "ds-test",
		}, ctx))

		cmd := cmdcall.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"relevance-fashion-fbt",
			"--profile", profile,
			"--partitions", "store_id=1",
			"--params-json", `{"skus": [{"sku_id": "target-1"}]}`,
			"--format", "json",
		})

		err = cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		out := outBuf.String()
		require.Contains(t, out, `"sku_id": "v2-params-sku"`)
		require.NotEmpty(t, capturedTelemetry)
		require.Contains(t, string(capturedTelemetry), "relevance-fashion-fbt")
	})
}
