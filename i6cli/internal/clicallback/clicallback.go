package clicallback

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"sync"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/execllel/execpool"
	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
)

// linePrefixWriter buffers incoming data line-by-line and prepends a prefix to each line.
type linePrefixWriter struct {
	mu     *sync.Mutex
	w      io.Writer
	prefix string
	buf    bytes.Buffer
}

func newLinePrefixWriter(w io.Writer, prefix string, mu *sync.Mutex) *linePrefixWriter {
	return &linePrefixWriter{
		mu:     mu,
		w:      w,
		prefix: prefix,
	}
}

func (p *linePrefixWriter) Write(data []byte) (int, error) {
	p.mu.Lock()
	defer p.mu.Unlock()

	p.buf.Write(data)
	for {
		line, err := p.buf.ReadBytes('\n')
		if err != nil {
			// Incomplete line remains in buffer
			p.buf.Write(line)
			break
		}
		if _, err := io.WriteString(p.w, p.prefix+string(line)); err != nil {
			return len(data), err
		}
	}
	return len(data), nil
}

func (p *linePrefixWriter) Flush() error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.buf.Len() > 0 {
		line := p.buf.String()
		p.buf.Reset()
		_, err := io.WriteString(p.w, p.prefix+line+"\n")
		return err
	}
	return nil
}

// Run executes cmdArgs passing input file and output file as the final two arguments:
// [cmd] [cmdArgs[1:]...] <input-file> <output-file>
// It serializes inputData to <input-file>, executes the process prefixing stdout with
// "callback [1]: " and stderr with "callback [2]: " directed to stderr, and unmarshals
// <output-file> into outputTarget.
func Run(ctx context.Context, cmdArgs []string, inputData any, outputTarget any, errWriters ...io.Writer) error {
	if len(cmdArgs) == 0 {
		return fmt.Errorf("callback command cannot be empty")
	}

	inTmp, err := os.CreateTemp("", "i6infer-in-*.json")
	if err != nil {
		return fmt.Errorf("failed to create input temp file: %w", err)
	}
	defer func() {
		errorz.Check(os.Remove(inTmp.Name()))
	}()

	outTmp, err := os.CreateTemp("", "i6infer-out-*.json")
	if err != nil {
		return fmt.Errorf("failed to create output temp file: %w", err)
	}
	defer func() {
		errorz.Check(os.Remove(outTmp.Name()))
	}()

	inputBytes, err := json.MarshalIndent(inputData, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal callback input data: %w", err)
	}
	if err := os.WriteFile(inTmp.Name(), inputBytes, 0o600); err != nil {
		return fmt.Errorf("failed to write callback input file: %w", err)
	}

	var errW io.Writer = os.Stderr
	if len(errWriters) > 0 && errWriters[0] != nil {
		errW = errWriters[0]
	}

	var writeMu sync.Mutex
	stdoutWriter := newLinePrefixWriter(errW, "callback [1]: ", &writeMu)
	stderrWriter := newLinePrefixWriter(errW, "callback [2]: ", &writeMu)

	args := append(append([]string{}, cmdArgs[1:]...), inTmp.Name(), outTmp.Name())
	cmd := execpool.Cmd(cmdArgs[0], args...).
		WithStdout(stdoutWriter).
		WithStderr(stderrWriter)

	res, err := execllel.RunOne(ctx, cmd)
	errorz.Check(stdoutWriter.Flush())
	errorz.Check(stderrWriter.Flush())

	if err != nil {
		exitCode := -1
		if res != nil && res.ExitCode != nil {
			exitCode = *res.ExitCode
		}
		return fmt.Errorf("callback command %q failed with exit code %d: %w", cmdArgs[0], exitCode, err)
	}

	outBytes, err := os.ReadFile(outTmp.Name())
	if err != nil {
		return fmt.Errorf("failed to read callback output file: %w", err)
	}

	if len(outBytes) > 0 && outputTarget != nil {
		if err := json.Unmarshal(outBytes, outputTarget); err != nil {
			return fmt.Errorf("failed to parse callback output JSON: %w", err)
		}
	}

	return nil
}

// MakeInferCallback creates an infer.InferCallback that delegates execution to the external command.
func MakeInferCallback(cmdArgs []string, onComplete ...func(postSelect map[string]any)) infer.InferCallback {
	return func(ctx context.Context, params, preSelect, postSelect any) error {
		input := map[string]any{
			"params":     params,
			"pre_select": preSelect,
		}
		var rawMap map[string]any
		if err := Run(ctx, cmdArgs, input, &rawMap); err != nil {
			return err
		}
		rawBytes, err := json.Marshal(rawMap)
		if err != nil {
			return fmt.Errorf("failed to serialize callback output: %w", err)
		}
		if err := json.Unmarshal(rawBytes, postSelect); err != nil {
			return fmt.Errorf("failed to unmarshal callback output into post_select: %w", err)
		}
		for _, cb := range onComplete {
			if cb != nil {
				cb(rawMap)
			}
		}
		return nil
	}
}
