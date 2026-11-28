package ui

import (
	"fmt"
	"io"
	"os"
	"sync"
	"time"

	"github.com/dustin/go-humanize"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"golang.org/x/term"
)

// ProgressBar manages rendering of upload progress to a writer (typically os.Stderr).
type ProgressBar struct {
	mu          sync.Mutex
	w           io.Writer
	isTTY       bool
	lastUpdate  time.Time
	lastPercent int
	width       int
	completed   bool
}

// NewProgressBar creates a new ProgressBar targeting writer w (if nil, defaults to os.Stderr).
func NewProgressBar(w io.Writer) *ProgressBar {
	if w == nil {
		w = os.Stderr
	}
	isTTY := false
	if f, ok := w.(*os.File); ok {
		isTTY = term.IsTerminal(int(f.Fd()))
	}
	return &ProgressBar{
		w:     w,
		isTTY: isTTY,
		width: 25,
	}
}

// Update renders the current progress state.
func (p *ProgressBar) Update(prog ingest.UploadProgress) {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.isTTY {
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

		fmt.Fprintf(p.w, "\r[%s] %5.1f%% (%s / %s) [%d/%d streams]",
			bar, prog.Percent, loadedStr, totalStr, prog.CompletedStreams, prog.TotalStreams)
	} else {
		currentPct := int(prog.Percent)
		if currentPct-p.lastPercent >= 25 || time.Since(p.lastUpdate) >= 5*time.Second || prog.Percent >= 100 {
			p.lastPercent = currentPct
			p.lastUpdate = time.Now()
			loadedStr := humanize.Bytes(uint64(prog.Loaded))
			totalStr := humanize.Bytes(uint64(prog.Total))
			fmt.Fprintf(p.w, "Upload progress: %5.1f%% (%s / %s) [%d/%d streams]\n",
				prog.Percent, loadedStr, totalStr, prog.CompletedStreams, prog.TotalStreams)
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
	if p.isTTY {
		fmt.Fprintln(p.w)
	}
}
