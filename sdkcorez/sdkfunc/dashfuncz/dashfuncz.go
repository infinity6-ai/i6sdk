package dashfuncz

import (
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
)

// DashFunc defines the strongly-typed contract for executing analytical SQL queries against local SQLite bundles.
type DashFunc interface {
	// Dataset returns the data lake dataset identifier.
	Dataset() lakedsz.Dataset
	// DashName returns the named query in the SQLite namedqueries table.
	DashName() string
	// Table returns the analytical dashboard table or bundle name (e.g. "dash").
	Table() string
	// Partitions returns key-value partition filters to identify the SQLite database partition bundle.
	Partitions() map[string]string
	// Params returns dynamic query argument bindings.
	Params() any
	// Output returns the schema definition for unmarshaling query results.
	Output() *schemaz.Schema
}

// UnimplementedDashFunc provides default panicking stubs for code generation.
type UnimplementedDashFunc struct{}

func (UnimplementedDashFunc) Dataset() lakedsz.Dataset {
	panic("Dataset not implemented: run 'go generate ./...'")
}

func (UnimplementedDashFunc) DashName() string {
	panic("DashName not implemented: run 'go generate ./...'")
}

func (UnimplementedDashFunc) Table() string {
	panic("Table not implemented: run 'go generate ./...'")
}

func (UnimplementedDashFunc) Partitions() map[string]string {
	panic("Partitions not implemented: run 'go generate ./...'")
}

func (UnimplementedDashFunc) Params() any {
	panic("Params not implemented: run 'go generate ./...'")
}

func (UnimplementedDashFunc) Output() *schemaz.Schema {
	panic("Output not implemented: run 'go generate ./...'")
}
