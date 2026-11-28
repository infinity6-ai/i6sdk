package exitcode_test

import (
	"errors"
	"fmt"
	"testing"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/stretchr/testify/require"
)

func TestUnitExitcode(t *testing.T) {
	type testScenario struct {
		name     string
		err      error
		wantCode int
		wantMsg  string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		gotCode := exitcode.Code(s.err)
		require.Equal(t, s.wantCode, gotCode)
		if s.err != nil && s.wantMsg != "" {
			require.Contains(t, s.err.Error(), s.wantMsg)
		}
	}

	t.Run("nil error returns Success code 0", func(t *testing.T) {
		check(t, testScenario{
			name:     "nil error",
			err:      nil,
			wantCode: exitcode.Success,
		})
	})

	t.Run("generic error defaults to General code 1", func(t *testing.T) {
		check(t, testScenario{
			name:     "generic error",
			err:      errors.New("something went wrong"),
			wantCode: exitcode.General,
			wantMsg:  "something went wrong",
		})
	})

	t.Run("New creates ExitError with specific code and message", func(t *testing.T) {
		err := exitcode.New(exitcode.Usage, "missing required flag: --dataset")
		check(t, testScenario{
			name:     "usage error",
			err:      err,
			wantCode: exitcode.Usage,
			wantMsg:  "missing required flag: --dataset",
		})
	})

	t.Run("Wrap encapsulates existing error with ExitError code", func(t *testing.T) {
		baseErr := errors.New("token expired")
		wrapped := exitcode.Wrap(exitcode.Auth, baseErr)
		check(t, testScenario{
			name:     "auth error wrap",
			err:      wrapped,
			wantCode: exitcode.Auth,
			wantMsg:  "token expired",
		})
		require.Equal(t, baseErr, errors.Unwrap(wrapped))
	})

	t.Run("Wrap returns nil if error is nil", func(t *testing.T) {
		wrapped := exitcode.Wrap(exitcode.Forbidden, nil)
		require.Nil(t, wrapped)
		require.Equal(t, exitcode.Success, exitcode.Code(wrapped))
	})

	t.Run("errors.As extracts ExitError through fmt.Errorf wrapping", func(t *testing.T) {
		baseErr := exitcode.New(exitcode.NotFound, "dataset not found")
		wrappedErr := fmt.Errorf("context wrapper: %w", baseErr)
		require.Equal(t, exitcode.NotFound, exitcode.Code(wrappedErr))
	})

	t.Run("StructuredError automatically maps HTTP codes to CLI exit codes", func(t *testing.T) {
		check(t, testScenario{
			name:     "HTTP 400 Bad Request maps to Usage exit code 2",
			err:      errorz.Detail(400, "InvalidInput", "missing field", true, errors.New("field required")),
			wantCode: exitcode.Usage,
			wantMsg:  "field required",
		})

		check(t, testScenario{
			name:     "HTTP 401 Unauthorized maps to Auth exit code 3",
			err:      errorz.Detail(401, "Unauthorized", "", true, errors.New("session expired")),
			wantCode: exitcode.Auth,
			wantMsg:  "session expired",
		})

		check(t, testScenario{
			name:     "HTTP 403 Forbidden maps to Forbidden exit code 4",
			err:      errorz.Detail(403, "AccessDenied", "", true, errors.New("insufficient grants")),
			wantCode: exitcode.Forbidden,
			wantMsg:  "insufficient grants",
		})

		check(t, testScenario{
			name:     "HTTP 404 NotFound maps to NotFound exit code 5",
			err:      errorz.Detail(404, "NotFound", "", true, errors.New("dataset not found")),
			wantCode: exitcode.NotFound,
			wantMsg:  "dataset not found",
		})

		check(t, testScenario{
			name:     "HTTP 500 InternalError maps to General exit code 1",
			err:      errorz.Detail(500, "InternalError", "", false, errors.New("database error")),
			wantCode: exitcode.General,
			wantMsg:  "database error",
		})

		// Wrapped with fmt.Errorf %w
		wrapped403 := fmt.Errorf("api failed: %w", errorz.Detail(403, "Denied", "", true, errors.New("forbidden")))
		require.Equal(t, exitcode.Forbidden, exitcode.Code(wrapped403))
	})
}
