package ui

import (
	"context"
	"fmt"
	"io"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/dustin/go-humanize"
	"github.com/infinity6-ai/i6sdk/sdkgov2/ingest"
	"golang.org/x/term"
)

// ProgressMode defines the display mode for operations with progress updates.
type ProgressMode string

const (
	ProgressModeBar  ProgressMode = "bar"
	ProgressModeLog  ProgressMode = "log"
	ProgressModeNone ProgressMode = "none"
)

// ResolveProgressMode resolves the progress mode from user flag, environment, or terminal detection.
// Priority:
// 1. flagVal (if non-empty)
// 2. I6_CLI_PROGRESS env var
// 3. Auto-detection: "bar" if w is TTY, else "log"
func ResolveProgressMode(flagVal string, w io.Writer) ProgressMode {
	v := strings.ToLower(strings.TrimSpace(flagVal))
	if v == "" {
		v = strings.ToLower(strings.TrimSpace(os.Getenv("I6_CLI_PROGRESS")))
	}

	switch v {
	case string(ProgressModeBar):
		return ProgressModeBar
	case string(ProgressModeLog):
		return ProgressModeLog
	case string(ProgressModeNone):
		return ProgressModeNone
	}

	if w == nil {
		w = os.Stderr
	}
	if f, ok := w.(*os.File); ok && term.IsTerminal(int(f.Fd())) {
		return ProgressModeBar
	}
	return ProgressModeLog
}

// ProgressBarOptions configures progress rendering.
type ProgressBarOptions struct {
	Writer      io.Writer
	Mode        ProgressMode
	Context     context.Context
	OnLog       func(ctx context.Context, prog ingest.UploadProgress)
	UpdateWidth int
}

// ProgressBar manages rendering of progress to terminal or logger.
type ProgressBar struct {
	mu          sync.Mutex
	w           io.Writer
	mode        ProgressMode
	ctx         context.Context
	onLog       func(ctx context.Context, prog ingest.UploadProgress)
	lastUpdate  time.Time
	lastPercent int
	width       int
	completed   bool
}

// NewProgressBar creates a new ProgressBar with configured options.
func NewProgressBar(opts ProgressBarOptions) *ProgressBar {
	if opts.Writer == nil {
		opts.Writer = os.Stderr
	}
	if opts.Mode == "" {
		opts.Mode = ResolveProgressMode("", opts.Writer)
	}
	if opts.UpdateWidth <= 0 {
		opts.UpdateWidth = 25
	}
	if opts.Context == nil {
		opts.Context = context.Background()
	}
	return &ProgressBar{
		w:     opts.Writer,
		mode:  opts.Mode,
		ctx:   opts.Context,
		onLog: opts.OnLog,
		width: opts.UpdateWidth,
	}
}

// Update renders or logs the current progress state according to the resolved mode.
func (p *ProgressBar) Update(prog ingest.UploadProgress) {
	p.mu.Lock()
	defer p.mu.Unlock()

	switch p.mode {
	case ProgressModeNone:
		return

	case ProgressModeBar:
		loadedStr := humanize.Bytes(uint64(prog.Loaded))
		totalStr := humanize.Bytes(uint64(prog.Total))

		barLen := int(prog.Percent / 100.0 * float64(p.width))
		if barLen > p.width {
			barLen = p.width
		}
		if barLen < 0 {
			barLen = 0
		}
		bar := ""
		for i := 0; i < barLen; i++ {
			bar += "="
		}
		if barLen < p.width {
			bar += ">"
			for i := barLen + 1; i < p.width; i++ {
				bar += " "
			}
		}

		prefix := ""
		if prog.IngestId != "" {
			prefix = fmt.Sprintf("[%s] ", prog.IngestId)
		}

		fmt.Fprintf(p.w, "\r%s[%s] %5.1f%% (%s / %s) [%d/%d streams]",
			prefix, bar, prog.Percent, loadedStr, totalStr, prog.CompletedStreams, prog.TotalStreams)

	case ProgressModeLog:
		currentPct := int(prog.Percent)
		if currentPct-p.lastPercent >= 25 || time.Since(p.lastUpdate) >= 5*time.Second || prog.Percent >= 100 {
			p.lastPercent = currentPct
			p.lastUpdate = time.Now()
			if p.onLog != nil {
				p.onLog(p.ctx, prog)
			} else {
				loadedStr := humanize.Bytes(uint64(prog.Loaded))
				totalStr := humanize.Bytes(uint64(prog.Total))
				prefix := ""
				if prog.IngestId != "" {
					prefix = fmt.Sprintf("[%s] ", prog.IngestId)
				}
				fmt.Fprintf(p.w, "%sUpload progress: %5.1f%% (%s / %s) [%d/%d streams]\n",
					prefix, prog.Percent, loadedStr, totalStr, prog.CompletedStreams, prog.TotalStreams)
			}
		}
	}
}

// Finish completes the progress bar and ensures proper line termination.
func (p *ProgressBar) Finish() {
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.completed {
		return
	}
	p.completed = true
	if p.mode == ProgressModeBar {
		fmt.Fprintln(p.w)
	}
}
