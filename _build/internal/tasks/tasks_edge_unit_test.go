package tasks

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execz"
	"github.com/stretchr/testify/require"
)

func TestUnitTasksEdgeBranchCheck(t *testing.T) {
	t.Parallel()
	tmpDir := t.TempDir()

	runGit := func(args ...string) {
		res := execz.Cmd("git", args...).Dir(tmpDir).Run()
		require.True(t, res.IsSuccess(), res.StderrString())
	}

	runGit("init", "-q", "-b", "feature-xyz")
	runGit("config", "user.name", "Test")
	runGit("config", "user.email", "test@test.local")
	require.NoError(t, os.WriteFile(filepath.Join(tmpDir, "README.md"), []byte("# test\n"), 0o644))
	runGit("add", "README.md")
	runGit("commit", "-m", "init")

	ctx := context.Background()
	r := execllel.New(ctx, execllel.Options{SuppressLifecycleLog: true})
	defer func() { _ = r.Close() }()

	err := ReleaseEdge(r, tmpDir)
	require.Error(t, err)
	require.Contains(t, err.Error(), "edge-release must be run from the 'main' branch")
}

func TestUnitTasksCheckRemoteEdgeCommit(t *testing.T) {
	t.Parallel()

	type testScenario struct {
		remoteCommit string
		statusCode   int
		testCommit   string
		wantErr      bool
		errMsg       string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if s.statusCode != 0 {
				w.WriteHeader(s.statusCode)
			}
			if s.remoteCommit != "" {
				_, _ = fmt.Fprintf(w, `{"commit": %q, "version": "v0.0.55-edge.%s"}`, s.remoteCommit, s.remoteCommit)
			}
		}))
		defer srv.Close()

		err := checkRemoteEdgeCommitWithURL(srv.URL, s.testCommit)
		if s.wantErr {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.errMsg)
			return
		}
		require.NoError(t, err)
	}

	t.Run("Matching commit halts with already released message", func(t *testing.T) {
		check(t, testScenario{
			remoteCommit: "cc3cd2a",
			testCommit:   "cc3cd2a",
			wantErr:      true,
			errMsg:       "already been released to the edge channel",
		})
	})

	t.Run("Different commit allows release", func(t *testing.T) {
		check(t, testScenario{
			remoteCommit: "cc3cd2a",
			testCommit:   "d4e5f6a",
			wantErr:      false,
		})
	})

	t.Run("Unknown commit allows release", func(t *testing.T) {
		check(t, testScenario{
			remoteCommit: "cc3cd2a",
			testCommit:   "unknown",
			wantErr:      false,
		})
	})

	t.Run("Empty commit allows release", func(t *testing.T) {
		check(t, testScenario{
			remoteCommit: "cc3cd2a",
			testCommit:   "",
			wantErr:      false,
		})
	})

	t.Run("Server 404 allows release (fail-safe)", func(t *testing.T) {
		check(t, testScenario{
			statusCode: http.StatusNotFound,
			testCommit: "cc3cd2a",
			wantErr:    false,
		})
	})
}

