# Infinity6 Go SDK (`sdkgo`)

Official Go SDK for the [Infinity6 Platform](https://infinity6.ai), providing unified client APIs for real-time machine learning inference, analytical dashboard queries, multi-stream data ingestion, and token management.

---

## Key Features

- **Unified Client Architecture**: Single `client.Client` entrypoint coordinating analytical queries, ML inference, ingestion, authentication, and token caching.
- **Pure Go / Zero CGO**: Powered by `modernc.org/sqlite` for cross-platform SQLite bundle evaluation without external C dependencies.
- **Local SQLite Bundle Caching**: Automatically downloads and caches partition-specific SQLite database bundles with HTTP ETag revalidation via `downloader`.
- **Three-Stage Inference Pipeline**: Coordinates pre-selection feature extraction SQL, remote TensorFlow model prediction (`tfinfer`), and post-selection hydration SQL into typed Go structs.
- **In-Flight Compressed Ingestion**: High-throughput parallel ingestion pipeline with dynamic gzip compression and chunked transfer encoding.
- **Contract-Driven Authentication**: Declarative authentication using `speclabeltokentype`; automatically derives scoped dataset access tokens from human user sessions when required.

---

## Installation

```bash
go get github.com/infinity6-ai/i6sdk/sdkgo
```

Requires Go 1.26 or higher.

---

## Quickstart & Initialization

### 1. Initializing with a Static Bearer Token

```go
package main

import (
	"context"
	"fmt"
	"log"

	"github.com/infinity6-ai/i6sdk/sdkgo/client"
)

func main() {
	ctx := context.Background()

	cli, err := client.New(ctx,
		client.WithToken("your-i6-token"),
	)
	if err != nil {
		log.Fatalf("failed to create client: %v", err)
	}

	fmt.Println("Client successfully initialized")
}
```

### 2. Initializing with Persistent Local Token Store

```go
cli, err := client.New(ctx,
	client.WithTokenDBPath("/path/to/tokens.db"),
)
```

---

## Core Services

### 1. Machine Learning Inference (`client.Infer()`)

The SDK executes ML recommendation and classification models through a 3-step pipeline:
1. **Pre-Selection Query**: Extracts candidate features from the model's cached SQLite database.
2. **TensorFlow Prediction**: Invokes remote or local inference on the candidate tensors.
3. **Post-Selection Query**: Joins, hydrates, and ranks recommendations.

#### Dynamic Query Execution (`Run`)

```go
res, err := cli.Infer().Run(ctx, infer.QueryOptions{
	Dataset:   "my-dataset",
	ModelName: "relevance-fashion-fbt",
	Partitions: map[string]string{
		"store_id": "1",
		"version":  "v1",
	},
	Limit: 10,
})
if err != nil {
	log.Fatalf("inference failed: %v", err)
}

fmt.Printf("Recommendation Batch: %v\n", res["rec_id"])
if results, ok := res["results"].([]any); ok {
	for _, cand := range results {
		fmt.Printf("Candidate: %v\n", cand)
	}
}
```

#### Typed Product Functions (`Execute`)

```go
import "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"

fn := &relevancefashioninferfbt.Func{
	Req: &relevancefashioninferfbt.Req{
		Input: &relevancefashioninferfbt.ReqInput{
			Dataset: "my-dataset",
			Partitions: map[string]string{
				"store_id": "1",
				"version":  "v1",
			},
		},
	},
}

status, err := cli.Infer().Execute(ctx, fn)
if err != nil || status != 200 {
	log.Fatalf("execution failed (status %d): %v", status, err)
}

for _, res := range fn.Resp.Output.PreSelect.Results {
	fmt.Printf("Result score: %f\n", res.Rating)
}
```

---

### 2. Analytical Dashboards (`client.Dash()`)

Execute analytical dashboard and aggregation queries against versioned SQLite analytical tables.

```go
import "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"

fn := &relevancefashiondashfunnel.Func{
	Req: &relevancefashiondashfunnel.Req{
		Input: &relevancefashiondashfunnel.ReqInput{
			Dataset: "my-dataset",
			Partitions: map[string]string{
				"store_id": "1",
			},
		},
	},
}

status, err := cli.Dash().Execute(ctx, fn)
if err != nil || status != 200 {
	log.Fatalf("dash query failed (status %d): %v", status, err)
}

fmt.Printf("Funnel metrics: %+v\n", fn.Resp.Output)
```

---

### 3. Parallel Data Ingestion (`client.Ingest()`)

Stream JSONL datasets with in-flight gzip compression and concurrent worker pool execution.

```go
import "github.com/infinity6-ai/i6sdk/sdkgo/ingest"

err := cli.Ingest().Upload(ctx, ingest.UploadOptions{
	Dataset: "my-dataset",
	Table:   "catalog",
	Streams: []io.Reader{file1, file2},
	Workers: 4,
	OnProgress: func(completed, total int) {
		fmt.Printf("Uploaded %d / %d batches\n", completed, total)
	},
})
if err != nil {
	log.Fatalf("ingestion upload failed: %v", err)
}
```

---

### 4. Token & Identity Management (`client.Tokens()`)

The SDK handles both human user session tokens (JWT + refresh tokens) and dataset-scoped machine tokens.

```go
// Import an existing raw token into the manager
res, err := cli.Tokens().ImportToken(ctx, rawTokenString)
if err != nil {
	log.Fatalf("failed to import token: %v", err)
}
fmt.Printf("Imported identity: %s (Type: %s)\n", res.TargetId, res.Kind)

// Automatically derive an in-flight dataset token from an active user session
dsToken, err := cli.Tokens().GetValidDatasetAccessToken(ctx, "my-dataset")
if err != nil {
	log.Fatalf("failed to derive dataset access token: %v", err)
}
```

---

### 5. Low-Level API Specification Calls (`client.Do()`)

Directly dispatch any API route defined in the platform catalog:

```go
import "github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"

api := &dszapidatasetlist.Api{}
status, err := cli.Do(ctx, api)
if err != nil || status != 200 {
	log.Fatalf("api call failed (status %d): %v", status, err)
}

for _, ds := range api.Resp.Payload.Datasets {
	fmt.Printf("Dataset: %s\n", ds.Dataset)
}
```

---

## Lowlevel Tier (`client.Lowlevel()`)

Engines under `client.Lowlevel()` are fully operational, first-class SDK calls with typed inputs and options, but carry an explicit disclaimer: **NO BACKWARDS COMPATIBILITY GUARANTEES**. Query names, schema layouts, tensor contracts, and local SQLite caching mechanisms may change across minor or patch releases without deprecation windows.

Canonical access is provided via `client.Lowlevel()`:

- **ML Inference Engine**: `cli.Lowlevel().Infer()` (also available via root `cli.Infer()`)
- **Analytical Query Engine**: `cli.Lowlevel().Dash()` (also available via root `cli.Dash()`)
- **Bundle Downloader & Store**: `cli.Lowlevel().Downloader()` (also available via root `cli.Downloader()`)
- **Cache Management**: `cli.Lowlevel().Cache()` (also available via root `cli.Cache()`)

### Example: Wiping Local SQLite Cache

```go
err := cli.Lowlevel().Cache().Wipe(ctx)
if err != nil {
	log.Fatalf("failed to wipe local cache: %v", err)
}
```

---

## License

Apache 2.0. Copyright (c) Infinity6 AI.
