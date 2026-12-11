package ingest

import "fmt"

// Format represents the required format and compression of data being ingested.
type Format string

const (
	FormatJsonl     Format = "jsonl"
	FormatJsonlGzip Format = "jsonl.gz"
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

// ContentType returns the MIME type for the format.
// It panics if the format is unknown or empty.
func (f Format) ContentType() string {
	switch f {
	case FormatJsonl, FormatJsonlGzip:
		return "application/x-ndjson"
	default:
		panic(fmt.Sprintf("ingest: unknown format %q", f))
	}
}

// MustGzip returns whether the stream must be compressed with gzip in flight before uploading.
// For FormatJsonl, it returns true (the uncompressed data will be gzipped in flight).
// For FormatJsonlGzip, it returns false (the data is already gzipped).
// It panics if the format is unknown or empty.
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
