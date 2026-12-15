# Infinity6 Web / JavaScript SDK Feature Tree (`CLIENT_TREE.md`)

This document outlines the complete feature tree and operational access paths available from the root `client` (`Sdk`) in `sdkweb`.

```
client (import { Sdk } from "@infinity6/sdk"; const client = new Sdk())
│
├─── 1. PRODUCT DOMAIN WORKFLOWS
│    │
│    └── .product ─────────────────► Product Domain Workflows Container
│        │
│        └── .relevance ───────────► Relevance Product Workflows (RelevanceFuncs)
│            │   # Analytical Dashboards:
│            ├── .fashionDashFunnelV1(req, opts)
│            ├── .fashionDashAttachedRevenueV1(req, opts)
│            ├── .fashionDashCoverageV1(req, opts)
│            ├── .fashionDashDisplayMetricsStatusV1(req, opts)
│            ├── .fashionDashImpactedMetricsByShowcaseCategoryV1(req, opts)
│            ├── .fashionDashImpactedMetricsBySkuV1(req, opts)
│            ├── .fashionDashListShowcaseCategoriesV1(req, opts)
│            │
│            │   # ML Recommendation Pipelines (with in-place hydration callback):
│            ├── .fashionFbtV1(req, selectResults, opts)
│            │
│            └── .samples ─────────► Pre-filled request template objects
│                ├── .fashionDashFunnelV1()
│                └── .fashionFbtV1()
│
│    # Note: client.relevance is also available as a direct convenience alias
│
├─── 2. PLATFORM SERVICES (No "Func" Abstraction)
│    │
│    ├── .ingest ──────────────────► Ingest Service Client
│    │   └── .upload({ dataset, table, streams, ... })
│    │
│    ├── .auth ────────────────────► Browser PKCE Auth & Session Manager
│    │   ├── .login(callbackUrl)
│    │   ├── .handleCallback()
│    │   ├── .logout()
│    │   ├── .user()
│    │   ├── .getAccessToken()
│    │   └── .refresh()
│    │
│    └── .tokens ──────────────────► LocalStorage / Memory Token Store
│        ├── .getValidAccessToken()
│        ├── .getValidDatasetAccessToken(dataset)
│        ├── .setUserToken(token)
│        ├── .setDatasetToken(dataset, token)
│        └── .clear()
│
├─── 3. REST APIS (Platform Microservices Catalog)
│    │
│    └── .apis ────────────────────► Platform Microservices (Apis)
│        ├── .user ────────────────► User & Auth endpoints (authMe, etc.)
│        ├── .dataset ─────────────► Dataset & Store endpoints (customerPortalCreate, etc.)
│        ├── .ingest ──────────────► Low-level ingest endpoints (urlGet, etc.)
│        ├── .pipe ────────────────► Pipeline triggers & schedulers
│        ├── .tf ──────────────────► Model inference RPCs
│        └── .samples ─────────────► Request sample templates for every endpoint
│
└─── 4. CONFIG & EVENT BUS
     ├── .config() ────────────────► Get active SdkConfig
     ├── .setConfig({...}) ────────► Update configuration
     └── .bind(eventName, fn) ─────► Listen to SDK telemetry and auth events

[Private Internal Engines: client._dash, client._infer, client._invoker]
```
