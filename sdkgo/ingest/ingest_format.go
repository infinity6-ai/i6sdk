package ingest

import "fmt"

// Format represents the required format and compression of data being ingested.
type Format string

const (
	FormatJsonl     Format = "jsonl"
	FormatJsonlGzip Format = "jsonlgz"
)

// Check panics if the format is not recognized or is empty.
func (f Format) Check() {
	switch f {
	case FormatJsonl, FormatJsonlGzip:
		return
	default:
		panic(fmt.Sprintf("ingest: unknown format %q", f))
	}
}

// MustGzip returns whether the stream must be compressed with gzip in flight before uploading.
func (f Format) MustGzip() bool {
	switch f {
	case FormatJsonl:
		return true
	case FormatJsonlGzip:
		return false
	default:
		panic(fmt.Sprintf("ingest: unknown format %q", f))
	}
}
