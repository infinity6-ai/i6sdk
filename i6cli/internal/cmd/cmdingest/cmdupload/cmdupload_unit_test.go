package cmdupload_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"

	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest/cmdupload"
	"github.com/stretchr/testify/require"
)

func TestUnitCmdUpload(t *testing.T) {
	var putCount int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "POST" && r.URL.Path == "/api/ingest/dataset/ds-upload-test/get-url" {
			w.Header().Set("Content-Type", "application/json")
			resp := &ingestzapigeturl.RespPayload{
				IngestId: "ing_test_123",
				Uploads: []string{
					"http://" + r.Host + "/put/1",
					"http://" + r.Host + "/put/2",
				},
			}
			_ = json.NewEncoder(w).Encode(resp)
			return
		}
		if r.Method == "PUT" && (r.URL.Path == "/put/1" || r.URL.Path == "/put/2") {
			atomic.AddInt32(&putCount, 1)
			w.WriteHeader(http.StatusOK)
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()

	t.Run("Uploads files in parallel and displays ingest id", func(t *testing.T) {
		tmpDir := t.TempDir()
		f1 := filepath.Join(tmpDir, "file1.json")
		f2 := filepath.Join(tmpDir, "file2.json")
		require.NoError(t, os.WriteFile(f1, []byte(`{"a": 1}`), 0644))
		require.NoError(t, os.WriteFile(f2, []byte(`{"b": 2}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-test"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			f1, f2,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)
		require.Equal(t, int32(2), atomic.LoadInt32(&putCount))

		out := outBuf.String()
		require.Contains(t, out, "ing_test_123")
		require.Contains(t, out, "Files Uploaded")
		require.Contains(t, out, "2")
	})

	t.Run("Writes Ingest ID to file when --ingest-id-out <path> is specified", func(t *testing.T) {
		tmpDir := t.TempDir()
		f1 := filepath.Join(tmpDir, "file1.json")
		require.NoError(t, os.WriteFile(f1, []byte(`{"a": 1}`), 0644))

		outIdFile := filepath.Join(tmpDir, "out", "ingest_id.txt")

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-id-file"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--ingest-id-out", outIdFile,
			"--profile", profile,
			f1,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)

		content, err := os.ReadFile(outIdFile)
		require.NoError(t, err)
		require.Equal(t, "ing_test_123\n", string(content))
	})

	t.Run("Emits raw Ingest ID to stdout when --ingest-id-out - is specified", func(t *testing.T) {
		tmpDir := t.TempDir()
		f1 := filepath.Join(tmpDir, "file1.json")
		require.NoError(t, os.WriteFile(f1, []byte(`{"a": 1}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-id-stdout"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		outBuf := new(bytes.Buffer)
		cmd.SetOut(outBuf)
		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--ingest-id-out", "-",
			"--profile", profile,
			f1,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)
		require.Equal(t, "ing_test_123\n", outBuf.String())
	})

	t.Run("Fails when file format cannot be detected and --data-format is omitted", func(t *testing.T) {
		tmpDir := t.TempDir()
		fUnknown := filepath.Join(tmpDir, "data.unknownext")
		require.NoError(t, os.WriteFile(fUnknown, []byte(`{"a": 1}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-unknown-ext"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			fUnknown,
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "unable to detect data format")
		require.Contains(t, err.Error(), "--data-format")
	})

	t.Run("Succeeds with unknown extension when --data-format is explicitly specified", func(t *testing.T) {
		tmpDir := t.TempDir()
		fUnknown := filepath.Join(tmpDir, "data.unknownext")
		require.NoError(t, os.WriteFile(fUnknown, []byte(`{"a": 1}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-override-fmt"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			"--data-format", "jsonl",
			fUnknown,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)
	})

	t.Run("Fails when invalid --data-format is provided", func(t *testing.T) {
		tmpDir := t.TempDir()
		f1 := filepath.Join(tmpDir, "file1.jsonl")
		require.NoError(t, os.WriteFile(f1, []byte(`{"a": 1}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-bad-fmt"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			"--data-format", "parquet",
			f1,
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "unsupported --data-format")
	})

	t.Run("Fails when batch contains conflicting file formats without --data-format", func(t *testing.T) {
		tmpDir := t.TempDir()
		fPlain := filepath.Join(tmpDir, "file.jsonl")
		fGz := filepath.Join(tmpDir, "file.jsonl.gz")
		require.NoError(t, os.WriteFile(fPlain, []byte(`{"a": 1}`), 0644))
		require.NoError(t, os.WriteFile(fGz, []byte(`{"b": 2}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-conflict-fmt"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			fPlain, fGz,
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "conflicting data formats detected in batch")
	})

	t.Run("Succeeds when --data-format jsonlgz is specified", func(t *testing.T) {
		tmpDir := t.TempDir()
		f := filepath.Join(tmpDir, "data.unknownext")
		require.NoError(t, os.WriteFile(f, []byte(`{"a": 1}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-jsonlgz-fmt"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			"--data-format", "jsonlgz",
			f,
		})

		err := cmd.ExecuteContext(ctx)
		require.NoError(t, err)
	})

	t.Run("Fails when legacy jsonl.gz format string is specified", func(t *testing.T) {
		tmpDir := t.TempDir()
		f := filepath.Join(tmpDir, "data.jsonl")
		require.NoError(t, os.WriteFile(f, []byte(`{"a": 1}`), 0644))

		ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)
		profile := "upload-legacy-fmt"
		require.NoError(t, cliconfig.SaveConfig(profile, &cliconfig.Config{
			UserzUrl:       srv.URL,
			DecsuiteUrl:    srv.URL,
			DefaultDataset: "ds-upload-test",
		}, ctx))

		cmd := cmdupload.New(ctx)
		cmd.PersistentFlags().String("profile", profile, "Profile")
		cmd.PersistentFlags().String("format", "", "Format")

		cmd.SetArgs([]string{
			"--table", "relevance-fashion-catalog",
			"--profile", profile,
			"--data-format", "jsonl.gz",
			f,
		})

		err := cmd.ExecuteContext(ctx)
		require.Error(t, err)
		require.Contains(t, err.Error(), "unsupported --data-format")
	})
}
