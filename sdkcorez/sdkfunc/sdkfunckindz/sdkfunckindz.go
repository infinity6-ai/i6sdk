package sdkfunckindz

// Typ discriminates between analytical dashboard queries and ML inference pipelines.
type Typ string

const (
	// TypClientInfer indicates a machine learning recommendation inference pipeline.
	TypClientInfer Typ = "client_infer"
	// TypClientQuery indicates an analytical SQLite dashboard query.
	TypClientQuery Typ = "client_query"
)
