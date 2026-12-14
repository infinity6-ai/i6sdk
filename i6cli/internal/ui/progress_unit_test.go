package ui_test

import (
	"bytes"
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/ui"
	"github.com/infinity6-ai/i6sdk/sdkgov2/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitProgressBar(t *testing.T) {
	t.Run("ResolveProgressMode handles explicit flags, env, and fallback", func(t *testing.T) {
		require.Equal(t, ui.ProgressModeBar, ui.ResolveProgressMode("bar", nil))
		require.Equal(t, ui.ProgressModeLog, ui.ResolveProgressMode("log", nil))
		require.Equal(t, ui.ProgressModeNone, ui.ResolveProgressMode("none", nil))

		t.Setenv("I6_CLI_PROGRESS", "none")
		require.Equal(t, ui.ProgressModeNone, ui.ResolveProgressMode("", nil))

		t.Setenv("I6_CLI_PROGRESS", "")
		// Buffer is not a terminal, defaults to log
		buf := new(bytes.Buffer)
		require.Equal(t, ui.ProgressModeLog, ui.ResolveProgressMode("", buf))
	})

	t.Run("Mode log invokes OnLog callback with structured progress", func(t *testing.T) {
		var logEvents []float64
		bar := ui.NewProgressBar(ui.ProgressBarOptions{
			Mode:    ui.ProgressModeLog,
			Context: t.Context(),
			OnLog: func(ctx context.Context, prog ingest.UploadProgress) {
				logEvents = append(logEvents, prog.Percent)
			},
		})

		bar.Update(ingest.UploadProgress{Percent: 25.0, TotalStreams: 4})
		bar.Update(ingest.UploadProgress{Percent: 50.0, TotalStreams: 4})
		bar.Update(ingest.UploadProgress{Percent: 100.0, TotalStreams: 4})
		bar.Finish()

		require.Len(t, logEvents, 3)
		require.Equal(t, 25.0, logEvents[0])
		require.Equal(t, 50.0, logEvents[1])
		require.Equal(t, 100.0, logEvents[2])
	})

	t.Run("Mode none produces zero output", func(t *testing.T) {
		buf := new(bytes.Buffer)
		bar := ui.NewProgressBar(ui.ProgressBarOptions{
			Writer: buf,
			Mode:   ui.ProgressModeNone,
		})

		bar.Update(ingest.UploadProgress{Percent: 50.0, TotalStreams: 4})
		bar.Finish()

		require.Empty(t, buf.String())
	})

	t.Run("Mode bar outputs ANSI carriage returns to writer", func(t *testing.T) {
		buf := new(bytes.Buffer)
		bar := ui.NewProgressBar(ui.ProgressBarOptions{
			Writer: buf,
			Mode:   ui.ProgressModeBar,
		})

		bar.Update(ingest.UploadProgress{
			Loaded:           500,
			Total:            1000,
			Percent:          50.0,
			CompletedStreams: 2,
			TotalStreams:     4,
		})
		bar.Finish()

		out := buf.String()
		require.Contains(t, out, "\r[")
		require.Contains(t, out, "50.0%")
		require.Contains(t, out, "\n")
	})
}
