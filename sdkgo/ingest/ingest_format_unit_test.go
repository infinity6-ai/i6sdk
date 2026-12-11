package ingest_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitFormatValidation(t *testing.T) {
	type testScenario struct {
		format      ingest.Format
		contentType string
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
				_ = s.format.ContentType()
			})
			require.PanicsWithValue(t, s.panicMsg, func() {
				_ = s.format.MustGzip()
			})
			return
		}

		require.NotPanics(t, func() {
			s.format.Check()
		})
		require.Equal(t, s.contentType, s.format.ContentType())
		require.Equal(t, s.mustGzip, s.format.MustGzip())
	}

	t.Run("Empty format panics because format is required", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format(""),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format ""`,
		})
	})

	t.Run("FormatJsonl has application/x-ndjson and MustGzip is true", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.FormatJsonl,
			contentType: "application/x-ndjson",
			mustGzip:    true,
		})
	})

	t.Run("FormatJsonlGzip has application/x-ndjson and MustGzip is false", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.FormatJsonlGzip,
			contentType: "application/x-ndjson",
			mustGzip:    false,
		})
	})

	t.Run("Unknown format panics on Check ContentType and MustGzip", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format("unknown-format"),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format "unknown-format"`,
		})
	})
}
