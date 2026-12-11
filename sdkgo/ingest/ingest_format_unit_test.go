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
		encoding    string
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
				_ = s.format.ContentEncoding()
			})
			return
		}

		require.NotPanics(t, func() {
			s.format.Check()
		})
		require.Equal(t, s.contentType, s.format.ContentType())
		require.Equal(t, s.encoding, s.format.ContentEncoding())
	}

	t.Run("Empty format panics because format is required", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format(""),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format ""`,
		})
	})

	t.Run("FormatJsonl has application/x-ndjson and no encoding", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.FormatJsonl,
			contentType: "application/x-ndjson",
			encoding:    "",
		})
	})

	t.Run("FormatJsonlGzip has application/x-ndjson and gzip encoding", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.FormatJsonlGzip,
			contentType: "application/x-ndjson",
			encoding:    "gzip",
		})
	})

	t.Run("Unknown format panics on Check ContentType ContentEncoding", func(t *testing.T) {
		check(t, testScenario{
			format:      ingest.Format("unknown-format"),
			shouldPanic: true,
			panicMsg:    `ingest: unknown format "unknown-format"`,
		})
	})
}
