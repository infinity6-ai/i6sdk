package ingest

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"os"
)

// StreamItem represents a readable stream with an optional known byte length.
type StreamItem struct {
	Reader io.Reader
	Size   int64
}

// FromReader wraps an io.Reader into a StreamItem with a known byte size (pass 0 if unknown).
func FromReader(r io.Reader, size int64) StreamItem {
	return StreamItem{
		Reader: r,
		Size:   size,
	}
}

// FromBytes creates a StreamItem from a raw byte slice.
func FromBytes(b []byte) StreamItem {
	return StreamItem{
		Reader: bytes.NewReader(b),
		Size:   int64(len(b)),
	}
}

// FromString creates a StreamItem from a string.
func FromString(s string) StreamItem {
	return FromBytes([]byte(s))
}

// FromFile creates a StreamItem from a local file path.
func FromFile(path string) (StreamItem, error) {
	file, err := os.Open(path)
	if err != nil {
		return StreamItem{}, fmt.Errorf("failed to open file %s: %w", path, err)
	}
	info, err := file.Stat()
	if err != nil {
		_ = file.Close()
		return StreamItem{}, fmt.Errorf("failed to stat file %s: %w", path, err)
	}
	return StreamItem{
		Reader: file,
		Size:   info.Size(),
	}, nil
}

type progressReader struct {
	r      io.Reader
	onRead func(n int)
	ctx    context.Context
}

func (p *progressReader) Read(buf []byte) (int, error) {
	if err := p.ctx.Err(); err != nil {
		return 0, err
	}
	n, err := p.r.Read(buf)
	if n > 0 && p.onRead != nil {
		p.onRead(n)
	}
	return n, err
}
