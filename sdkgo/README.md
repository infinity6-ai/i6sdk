# Infinity6 Go SDK (`sdkgo`)

Official high-performance, concurrency-safe Go client SDK for Infinity6 services, ML inference pipelines, SQLite analytics, streaming ingestion, and token lifecycle management.

[![Go Version](https://img.shields.io/badge/go-%3E%3D1.24-blue.svg)](https://golang.org)
[![Status](https://img.shields.io/badge/status-active-success.svg)]()

---

## Features

- **Root `Sdk` Container**: Single, unified client instance organizing all platform capabilities into clean, domain-specific functional groups (`sdk.Infer()`, `sdk.Dash()`, `sdk.Ingest()`, `sdk.Tokens()`, `sdk.Relevance()`, `sdk.Apis()`).
- **Zero CGO**: Pure Go implementation using `modernc.org/sqlite` for local caching and analytical query execution with zero external C dependencies.
- **Contract Specification (`sdkspecz`)**: Strictly configured via `sdkspecz.SdkConfig` with zero type-aliasing. Built-in environment presets (`sdkspecz.DefaultConfig()`, `sdkspecz.SandboxConfig()`, `sdkspecz.StagingConfig()`).
- **Silent Token Renewal & Ingestion**: Automatic background JWT token inspection, automatic token type detection, and silent renewal for user and dataset tokens.
- **Pluggable Persistence**: In-memory ephemeral storage or persistent WAL-mode SQLite token storage (`tokenstore.NewSqlite()`).

---

## Installation

```bash
go get github.com/infinity6-ai/i6sdk/sdkgo
go get github.com/infinity6-ai/i6sdk/sdkspecz
```

---

## Quickstart

```go
package main

import (
	"context"
	"fmt"
	"log"

	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

func main() {
	ctx := context.Background()

	// 1. Initialize Sdk container using default configuration presets
	cfg := sdkspecz.DefaultConfig()
	cfg.Token = "my_access_token"

	sdk, err := client.New(ctx, cfg)
	if err != nil {
		log.Fatalf("failed to create sdk: %v", err)
	}

	// 2. Call product workflows directly
	// e.g. sdk.Relevance().FashionFbtV1(ctx, fn)
	// e.g. sdk.Relevance().FashionDashFunnelV1(ctx, fn)

	// 3. Execute core runtime engines
	// e.g. sdk.Infer().Run(ctx, inferOpts)
	// e.g. sdk.Dash().Query(ctx, dashOpts)
	// e.g. sdk.Ingest().Upload(ctx, uploadOpts)

	// 4. Or dispatch low-level HTTP API endpoints via Apis() escape hatch
	api := &dszapidatasetlist.Api{}
	status, err := sdk.Apis().Dataset().ListDatasets(ctx, api)
	if err != nil {
		log.Fatalf("api call failed: %v", err)
	}

	fmt.Printf("HTTP Status: %d, Datasets: %d\n", status, len(api.Resp.Payload.Datasets))
}
```

---

## Capability Groups

| Capability | Method | Description |
| :--- | :--- | :--- |
| **ML Inference** | `sdk.Infer()` | 3-step candidate generation, TF prediction, and recommendation hydration. |
| **Analytics** | `sdk.Dash()` | Local analytical SQLite queries against pre-aggregated database bundles. |
| **Ingestion** | `sdk.Ingest()` | Multi-stream parallel file uploads using presigned PUT URLs with progress tracking. |
| **Auth & Tokens** | `sdk.Tokens()` | Dynamic token retrieval, automatic silent renewal, and token ingestion. |
| **Product Workflows** | `sdk.Relevance()` | High-level business functions (e.g. fashion recommendations, funnel analytics). |
| **Raw APIs** | `sdk.Apis()` | Direct access to all 55+ platform RPC endpoints (`User`, `Dataset`, `Ingest`, `Pipe`, `Tf`). |

---

## Testing

```bash
# Test sdkgo component
./comp.sh sdkgo test

# Run full monorepo verification
./build.sh test
```
