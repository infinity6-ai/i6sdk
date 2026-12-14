package ingest_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitIngestFormat(t *testing.T) {
	t.Run("Valid formats pass Check()", func(t *testing.T) {
		ingest.FormatJsonl.Check()
		ingest.FormatJsonlGzip.Check()
	})

	t.Run("Invalid format panics in Check()", func(t *testing.T) {
		require.Panics(t, func() {
			ingest.Format("csv").Check()
		})
		require.Panics(t, func() {
			ingest.Format("").Check()
		})
	})

	t.Run("MustGzip correctly identifies formats needing gzip in-flight", func(t *testing.T) {
		require.True(t, ingest.FormatJsonl.MustGzip())
		require.False(t, ingest.FormatJsonlGzip.MustGzip())
	})
}
