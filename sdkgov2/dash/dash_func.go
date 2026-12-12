package dash

import (
	"encoding/json"
	"fmt"
)

// DashFunc defines the strictly-typed contract for executing analytical SQL queries against the local dashboard bundle.
// Implementations provide the dataset location, query identifier, partitions, dynamic parameters, and a callback
// to hydrate the strongly-typed result from raw JSON.
type DashFunc interface {
	// Dataset returns the data lake dataset identifier (e.g. "orders", "demo_fashion").
	Dataset() string
	// DashName returns the named query identifier inside the SQLite bundle (e.g. "dash-sales-summary").
	DashName() string
	// Table returns the optional analytical dashboard table name or path (defaults to "dash").
	Table() string
	// Partitions returns key-value filters to identify the correct SQLite database partition bundle.
	Partitions() map[string]string
	// Params returns the dynamic parameter values bound to the SQL query.
	Params() any
	// SetResult hydrates the raw JSON output bytes returned by the 'ret' column into the concrete result type.
	SetResult(data []byte) error
}

// Query is a generic, reusable implementation of DashFunc for arbitrary analytical queries.
type Query[T any] struct {
	// DatasetName specifies the lake dataset identifier.
	DatasetName string
	// Name specifies the named query identifier.
	Name string
	// TableName overrides the default analytical table.
	TableName string
	// PartitionMap provides partitioning filters.
	PartitionMap map[string]string
	// Parameters provides dynamic query arguments.
	Parameters any
	// Result holds the fully unmarshaled and hydrated query output after execution.
	Result T
}

// Dataset implements DashFunc.Dataset.
func (q *Query[T]) Dataset() string {
	return q.DatasetName
}

// DashName implements DashFunc.DashName.
func (q *Query[T]) DashName() string {
	return q.Name
}

// Table implements DashFunc.Table.
func (q *Query[T]) Table() string {
	return q.TableName
}

// Partitions implements DashFunc.Partitions.
func (q *Query[T]) Partitions() map[string]string {
	return q.PartitionMap
}

// Params implements DashFunc.Params.
func (q *Query[T]) Params() any {
	return q.Parameters
}

// SetResult implements DashFunc.SetResult.
func (q *Query[T]) SetResult(data []byte) error {
	if len(data) == 0 {
		return nil
	}
	if err := json.Unmarshal(data, &q.Result); err != nil {
		return fmt.Errorf("dash: failed to unmarshal result for query %q: %w", q.Name, err)
	}
	return nil
}
