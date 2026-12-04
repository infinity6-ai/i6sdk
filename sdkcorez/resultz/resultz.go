// Package resultz defines the Result interface and domain-specific result artifacts
// produced by analytical or pipeline jobs in the Data Lake.
package resultz

import (
	"context"

	"github.com/infinity6-ai/gox/commonz/urlz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbpathz"
)

// Result represents an analytical or pipeline result artifact produced in the Data Lake.
type Result interface {
	// Schema returns the schema definition of the result data.
	Schema() *schemaz.Schema
	// ResultName returns the canonical name of this result type.
	ResultName() string

	// QuerySchema returns the parameter schema used to query or locate the result.
	QuerySchema() *schemaz.Schema
	// Path returns the Data Lake storage path where the result file is located.
	Path() laketbpathz.Path
	// Download fetches and deserializes the result file from the provided URL.
	Download(ctx context.Context, u *urlz.Url) bool
}
