// Package tabledataz provides the TableData interface, schema definitions,
// and validation helpers for data lake tables.
package tabledataz

import (
	"time"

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
