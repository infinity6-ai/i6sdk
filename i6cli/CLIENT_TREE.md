# Infinity6 CLI Command Tree (`CLIENT_TREE.md`)

This document outlines the complete command and subgroup hierarchy available in `i6cli` (`i6`).

```
i6
│
├─── 1. DOMAIN & PRODUCT WORKFLOWS
│    │
│    └── product ──────────────────► Product domain workflows (hierarchical & reflection)
│        ├── list                  ──► List all registered product workflows across groups
│        ├── describe <id>         ──► Print schema definitions for a product workflow
│        ├── sample <id>           ──► Generate pre-filled JSON request sample
│        ├── call <id>             ──► Execute a product workflow with JSON payload
│        │
│        └── relevance             ──► Relevance product domain command group
│            ├── fashion-fbt       ──► ML recommendation pipeline (call, describe, sample)
│            ├── fashion-dash-funnel
│            ├── fashion-dash-attached-revenue
│            ├── fashion-dash-coverage
│            ├── fashion-dash-display-metrics-status
│            ├── fashion-dash-impacted-metrics-by-showcase-category
│            ├── fashion-dash-impacted-metrics-by-sku
│            └── fashion-dash-list-showcase-categories
│
├─── 2. LOWLEVEL TIER (No Backwards Compatibility Guarantee)
│    │
│    ├── lowlevel ─────────────────► Low-level engines and internal operational tools
│    │   ├── infer                 ──► Model inference and tensor inspection (list, metadata, run)
│    │   ├── dash                  ──► Analytical SQLite dashboard querying (list, query)
│    │   └── cache                 ──► Local SQLite bundle cache and versioned storage (wipe)
│    │
│    ├── dash ─────────────────────► [LOWLEVEL] Analytics and SQLite dashboard querying
│    │   ├── list                  ──► List supported analytical queries across groups
│    │   └── query                 ──► Execute an analytical query against a SQLite bundle
│    │
│    └── infer ────────────────────► [LOWLEVEL] Model inference and tensor inspection
│        ├── list                  ──► List supported ML models across groups
│        ├── run                   ──► Execute ML model prediction pipeline with local SQLite DB
│        └── metadata              ──► Inspect ML model metadata and tensor I/O definitions
│
├─── 3. PLATFORM DATA & PIPELINES
│    │
│    ├── ingest ───────────────────► Lake data ingestion & batch uploads
│    │   ├── upload                ──► Stream NDJSON / CSV files or directories into lake tables
│    │   ├── get-url               ──► Generate signed S3/GCS upload URLs
│    │   └── summary               ──► Inspect lake batch loading results and catalog status
│    │
│    ├── dataset ──────────────────► Datasets, stores, tables, and keys
│    │   ├── list                  ──► List authorized datasets
│    │   ├── get                   ──► Inspect detailed dataset metadata
│    │   ├── table                 ──► Table operations (list, schema)
│    │   ├── store                 ──► Store operations (create, list, display)
│    │   └── keys                  ──► Manage remote machine / robot keys
│    │
│    └── pipe ─────────────────────► Pipelines and automated schedulers
│        ├── list                  ──► List active data processing pipelines
│        ├── get                   ──► Inspect pipeline run status
│        └── scheduler             ──► Manage recurring automated schedulers
│            └── list              ──► List pipeline schedulers
│
├─── 4. AUTHENTICATION & SECURITY
│    │
│    ├── auth ─────────────────────► Authentication and session management
│    │   ├── login                 ──► Interactive browser or device code login
│    │   ├── me                    ──► Inspect active authenticated identity
│    │   ├── token                 ──► Ingest user or robot token into local profile
│    │   ├── status                ──► Check current authentication status
│    │   ├── inspect               ──► Decode and inspect raw JWT payload
│    │   └── logout                ──► Revoke active session credentials
│    │
│    ├── whoami ───────────────────► Convenience alias for 'auth me'
│    │
│    └── tokens ───────────────────► Profile tokens and credential diagnostics
│        ├── check                 ──► Audit health and expiration of cached tokens
│        ├── inspect               ──► Inspect decoded claims and permissions
│        ├── user                  ──► Manage user access and refresh tokens
│        ├── dataset-access        ──► Manage dataset-scoped access tokens
│        ├── dataset-refresh       ──► Manage dataset-scoped refresh tokens
│        └── raw                   ──► Stateless cryptographic token operations
│
├─── 5. PLATFORM REST APIS
│    │
│    └── apis ─────────────────────► Platform REST RPC endpoints (hierarchical & reflection)
│        ├── list                  ──► List all 51 registered platform RPC endpoints
│        ├── describe <id>         ──► Print request/response schema for an API
│        ├── sample <id>           ──► Generate pre-filled JSON request sample
│        ├── call <id>             ──► Execute an API call directly over HTTP
│        │
│        ├── dataset               ──► Dataset & Store APIs (datasets-list, domain-get, etc.)
│        ├── user                  ──► User & Identity APIs (auth-me, password-signin, etc.)
│        ├── ingest                ──► Lake Ingest APIs (get-url, batch-summary, stream-event)
│        ├── pipe                  ──► Pipeline & Scheduler APIs (main-start, etc.)
│        ├── tf                    ──► Model inference APIs (model-predict, metadata-get)
│        └── dummy                 ──► Platform test endpoints (sample-fraction)
│
└─── 6. CLI CONFIGURATION & SYSTEM
     │
     ├── cache ────────────────────► [LOWLEVEL] Manage local SDK filesystem cache
     │   └── wipe                  ──► Wipe all local cached SQLite bundles and assets
     │
     ├── config ───────────────────► Local profile configuration and defaults
     │   ├── init                  ──► Initialize a new configuration profile
     │   ├── list                  ──► List available configuration profiles
     │   ├── show                  ──► Display active profile settings
     │   ├── set                   ──► Update profile setting (urls, timeouts)
     │   ├── unset                 ──► Reset profile setting to default
     │   └── delete                ──► Remove a configuration profile
     │
     ├── update ───────────────────► Self-update manager
     │   ├── check                 ──► Check for CLI updates
     │   └── do                    ──► In-place update to latest version
     │
     └── version                   ──► Print the current CLI version
```
