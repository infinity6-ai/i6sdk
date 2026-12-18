# Infinity6 Python SDK Feature Tree (`CLIENT_TREE.md`)

This document outlines the complete feature tree and operational access paths available from the root `client` (`Sdk`) in `sdkpy`.

```
client (from i6sdkpy import create_client; client = create_client())
│
├─── 1. PRODUCT DOMAIN WORKFLOWS
│    │
│    └── .product ─────────────────► Product Domain Workflows Container
│        │
│        └── .relevance ───────────► Relevance Product Workflows (RelevanceFuncs)
│            │   # Analytical Dashboards:
│            ├── .fashion_dash_funnel_v1(req, opts)
│            ├── .fashion_dash_attached_revenue_v1(req, opts)
│            ├── .fashion_dash_coverage_v1(req, opts)
│            ├── .fashion_dash_display_metrics_status_v1(req, opts)
│            ├── .fashion_dash_impacted_metrics_by_showcase_category_v1(req, opts)
│            ├── .fashion_dash_impacted_metrics_by_sku_v1(req, opts)
│            ├── .fashion_dash_list_showcase_categories_v1(req, opts)
│            │
│            │   # ML Recommendation Pipelines (with in-place hydration callback):
│            ├── .fashion_fbt_v1(req, select_results=..., opts=...)
│            │
│            └── .samples ─────────► Pre-filled request template dictionaries
│                ├── .fashion_dash_funnel_v1()
│                └── .fashion_fbt_v1()
│
├─── 2. PLATFORM SERVICES (No "Func" Abstraction)
│    │
│    ├── .ingest ──────────────────► Lake Ingestion Client
│    │   └── .upload(dataset=..., table=..., streams=...)
│    │
│    ├── .auth ────────────────────► Authentication & Identity Client
│    │   ├── .sign_in(email, password)
│    │   ├── .sign_out()
│    │   ├── .refresh()
│    │   ├── .get_valid_access_token()
│    │   ├── .device_code_start()
│    │   └── .device_code_poll()
│    │
│    └── .tokens ──────────────────► Token Storage & Cache
│        ├── .get_valid_access_token()
│        ├── .get_valid_dataset_access_token(dataset)
│        ├── .set_user_token(token)
│        ├── .set_dataset_token(dataset, token)
│        └── .clear()
│
├─── 3. REST APIS (Platform Microservices Catalog)
│    │
│    └── .apis ────────────────────► Platform Microservices (Apis)
│        ├── .user ────────────────► User & Auth endpoints (auth_me, password_signin, etc.)
│        ├── .dataset ─────────────► Lake & Dataset endpoints (customer_portal_create, etc.)
│        ├── .ingest ──────────────► Low-level ingest endpoints (url_get, batch_summary)
│        ├── .pipe ────────────────► Pipeline triggers & schedulers
│        ├── .tf ──────────────────► Model inference RPCs
│        └── .samples ─────────────► Request sample templates for every endpoint
│
├─── 4. LOWLEVEL TIER (No Backwards Compatibility Guarantee)
│    │
│    └── .lowlevel ────────────────► Lowlevel Services Container (Lowlevel)
│        ├── .infer ───────────────► ML Recommendation & Scoring Engine (Infer)
│        │   └── .run(dataset=..., model_name=..., partitions=..., params=...)
│        ├── .dash ────────────────► Analytical SQLite Query Engine (Dash)
│        │   ├── .run(dataset=..., table=..., partitions=..., query_name=...)
│        │   └── .query(opts=...)
│        ├── .downloader ──────────► Versioned Bundle Downloader & Asset Store
│        ├── .fs ──────────────────► Versioned Filesystem Cache Store
│        └── .cache ───────────────► Local SQLite Bundle & Asset Cache (Cache)
│
├─── 5. CACHE & STORAGE
│    │
│    └── .cache ───────────────────► Local SQLite Bundle & Asset Cache
│        ├── .wipe()               ──► Unconditionally wipe all local cached bundles
│        └── .path()               ──► Local filesystem cache directory path
│
└─── 6. CONFIG & UTILITIES
     ├── .config() ────────────────► Get active SdkConfig
     └── .set_config({...}) ───────► Overwrite config (urls, storage, timeouts)

[Private Internal Engines: client._dash, client._infer, client._invoker, client._fs, client._downloader]
```
