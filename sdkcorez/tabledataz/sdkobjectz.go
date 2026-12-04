// Package tabledataz provides the TableData interface, schema definitions,
// validation helpers, and nullable BigQuery field converters for data lake tables.
package tabledataz

import (
	"time"

	"github.com/infinity6-ai/gox/commonz/strconvz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
)

// TableData represents a typed table record in the BigQuery / Data Lake storage layer.
type TableData interface {
	// Schema returns the schemaz schema definition for the table data struct.
	Schema() *schemaz.Schema
	// Table returns the lake table name associated with this data type.
	Table() laketbnamez.TableName
	// SetDataset populates the dataset identifier on the record during ingestion.
	SetDataset(dataset lakedsz.Dataset)
	// SetIngestedAt populates the ingestion timestamp on the record.
	SetIngestedAt(ingestedAt string)
	// Validate verifies that required fields and constraints on the record are met.
	Validate() error
	// GetCreatedAt returns the record creation timestamp, or nil if not applicable.
	GetCreatedAt() *time.Time
}

// UnimplementedTableData can be embedded into table structs to satisfy the TableData interface
// when generated schema files have not yet been produced.
type UnimplementedTableData struct{}

// Schema panics indicating that the schema generator has not yet been run.
func (UnimplementedTableData) Schema() *schemaz.Schema {
	panic("Schema not implemented: run 'go generate ./...'")
}

// NewBqNullString returns a pointer to val, suitable for nullable BigQuery string fields.
func NewBqNullString(val string) *string {
	return &val
}

// ParseBqNullString returns a schemaz.Parser factory for nullable BigQuery string fields.
func ParseBqNullString(out **string) func() *schemaz.Parser[string] {
	return func() *schemaz.Parser[string] {
		return &schemaz.Parser[string]{
			Parse: func(v string) {
				if v == "" {
					*out = nil
				} else {
					*out = &v
				}
			},
			Format: func() (string, any) {
				if *out == nil {
					return "", *out
				}
				return **out, *out
			},
		}
	}
}

// NewBqNullFloat64 returns a pointer to val, suitable for nullable BigQuery float64 fields.
func NewBqNullFloat64(val float64) *float64 {
	return &val
}

// NewBqNullInt64 returns a pointer to val, suitable for nullable BigQuery int64 fields.
func NewBqNullInt64(val int64) *int64 {
	return &val
}

// ParseBqNullFloat64 returns a schemaz.Parser factory for nullable BigQuery float64 fields.
func ParseBqNullFloat64(out **float64) func() *schemaz.Parser[string] {
	return func() *schemaz.Parser[string] {
		return &schemaz.Parser[string]{
			Parse: func(v string) {
				if v == "" {
					*out = nil
					return
				}
				var f float64
				strconvz.MustParseNumberInto(v, &f)
				*out = &f
			},
			Format: func() (string, any) {
				if *out == nil {
					return "", *out
				}
				return strconvz.FormatNumber(**out), *out
			},
		}
	}
}

// ParseBqNullInt64 returns a schemaz.Parser factory for nullable BigQuery int64 fields.
func ParseBqNullInt64(out **int64) func() *schemaz.Parser[string] {
	return func() *schemaz.Parser[string] {
		return &schemaz.Parser[string]{
			Parse: func(v string) {
				if v == "" {
					*out = nil
					return
				}
				var i int64
				strconvz.MustParseNumberInto(v, &i)
				*out = &i
			},
			Format: func() (string, any) {
				if *out == nil {
					return "", *out
				}
				return strconvz.FormatNumber(**out), *out
			},
		}
	}
}

// ParseTime returns a schemaz.Parser factory for parsing RFC3339 timestamp strings into time.Time.
func ParseTime(out *time.Time) func() *schemaz.Parser[string] {
	return func() *schemaz.Parser[string] {
		return &schemaz.Parser[string]{
			Parse: func(v string) {
				t, err := time.Parse(time.RFC3339, v)
				if err == nil {
					*out = t
				}
			},
			Format: func() (string, any) {
				if out.IsZero() {
					return "", *out
				}
				return out.Format(time.RFC3339), *out
			},
		}
	}
}
