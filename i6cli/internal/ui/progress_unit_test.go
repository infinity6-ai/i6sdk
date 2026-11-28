package ui_test

import (
	"bytes"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/ui"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitProgressBar(t *testing.T) {
	t.Run("Non-interactive progress logs periodically to buffer", func(t *testing.T) {
		buf := new(bytes.Buffer)
		bar := ui.NewProgressBar(buf)

		bar.Update(ingest.UploadProgress{
			Loaded:           250,
			Total:            1000,
			Percent:          25.0,
			CompletedStreams: 1,
			TotalStreams:     4,
		})

		bar.Update(ingest.UploadProgress{
			Loaded:           500,
			Total:            1000,
			Percent:          50.0,
			CompletedStreams: 2,
			TotalStreams:     4,
		})

		bar.Update(ingest.UploadProgress{
			Loaded:           1000,
			Total:            1000,
			Percent:          100.0,
			CompletedStreams: 4,
			TotalStreams:     4,
		})

		bar.Finish()

		out := buf.String()
		require.Contains(t, out, "25.0%")
		require.Contains(t, out, "50.0%")
		require.Contains(t, out, "100.0%")
		require.Contains(t, out, "[4/4 streams]")
	})
}
