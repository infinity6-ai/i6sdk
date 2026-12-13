package dashfuncz

import (
	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

// DashDataRefs provides the 3 schema nodes required for an analytical dashboard SQL query.
type DashDataRefs struct {
	// Input provides the schema definition for request arguments (dataset, params).
	Input *schemaz.Schema
	// Partitions provides the schema definition for partition keys (store_id, etc.).
	Partitions *schemaz.Schema
	// Output provides the schema definition for the hydrated analytical query results.
	Output *schemaz.Schema
}

// DashSpec contains analytical SQLite query metadata.
type DashSpec struct {
	// Id is the named query identifier matching SQLite namedqueries (e.g. "relevance-fashion-dash-funnel").
	Id string
	// Version is the query version string (e.g. "v1").
	Version string
	// Table is the analytical dashboard table or bundle name (e.g. "dash").
	Table string
}

// DashFunc defines the contract for analytical dashboard SQL queries.
type DashFunc interface {
	// DashSpec returns the query metadata and named SQLite identifier.
	DashSpec() DashSpec
	// DashDataRefs returns the 3 schema nodes governing the analytical query.
	DashDataRefs() *DashDataRefs
}

// UnimplementedDashFunc provides default panicking stubs for code generation.
type UnimplementedDashFunc struct{}

func (UnimplementedDashFunc) DashSpec() DashSpec {
	panic("DashSpec not implemented: run 'go generate ./...'")
}

func (UnimplementedDashFunc) DashDataRefs() *DashDataRefs {
	panic("DashDataRefs not implemented: run 'go generate ./...'")
}
