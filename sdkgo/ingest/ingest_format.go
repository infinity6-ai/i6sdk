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

// ContentEncoding returns the HTTP Content-Encoding header value (e.g. "gzip").
// It panics if the format is unknown or empty.
func (f Format) ContentEncoding() string {
	switch f {
	case FormatJsonl:
		return ""
	case FormatJsonlGzip:
		return "gzip"
	default:
		panic(fmt.Sprintf("ingest: unknown format %q", f))
	}
}
