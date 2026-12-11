package ingest_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitFormatValidation(t *testing.T) {
	type testScenario struct {
		format      ingest.Format
		mustGzip    bool
		shouldPanic bool
		panicMsg    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		if s.shouldPanic {
			require.PanicsWithValue(t, s.panicMsg, func() {
				s.format.Check()
			})
			require.PanicsWithValue(t, s.panicMsg, func() {
				_ = s.format.MustGzip()
			})
			return
		}

		require.NotPanics(t, func() {
			s.format.Check()
		})
		require.Equal(t, s.mustGzip, s.format.MustGzip())
	}

	t.Run("Empty format panics because format is required", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format(""),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format ""`,
		})
	})

	t.Run("FormatJsonl has MustGzip is true", func(t *testing.T) {
		check(t, testScenario{
			format:   ingest.FormatJsonl,
			mustGzip: true,
		})
	})

	t.Run("FormatJsonlGzip has MustGzip is false", func(t *testing.T) {
		check(t, testScenario{
			format:   ingest.FormatJsonlGzip,
			mustGzip: false,
		})
	})

	t.Run("Unknown format panics on Check and MustGzip", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format("unknown-format"),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format "unknown-format"`,
		})
	})
}
