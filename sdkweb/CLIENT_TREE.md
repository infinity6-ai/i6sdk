# Infinity6 Web / JavaScript SDK Feature Tree (`CLIENT_TREE.md`)

This document outlines the complete feature tree and operational access paths available from the root `client` (`Sdk`) in `sdkweb`.

## 1. Client Feature Tree

```
client (import { Sdk } from "@infinity6/sdk"; const client = new Sdk())
│
├─── 1. DOMAIN WORKFLOWS (Product Capabilities)
│    │
│    └── .relevance ───────────────► Relevance Product Workflows (RelevanceFuncs)
│        │   # Analytical Dashboards:
│        ├── .fashionDashFunnelV1(req, opts)
│        ├── .fashionDashAttachedRevenueV1(req, opts)
│        ├── .fashionDashCoverageV1(req, opts)
│        ├── .fashionDashDisplayMetricsStatusV1(req, opts)
│        ├── .fashionDashImpactedMetricsByShowcaseCategoryV1(req, opts)
│        ├── .fashionDashImpactedMetricsBySkuV1(req, opts)
│        ├── .fashionDashListShowcaseCategoriesV1(req, opts)
│        │
│        │   # ML Recommendation Pipelines (with in-place hydration callback):
│        ├── .fashionFbtV1(req, selectResults, opts)
│        │
│        └── .samples ─────────────► Pre-filled request template objects
│            ├── .fashionDashFunnelV1()
│            └── .fashionFbtV1()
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

---

## 2. Code Walkthrough

```typescript
import { Sdk, defaultConfig } from "@infinity6/sdk";

// 1. Initialize client using default production presets
const client = new Sdk(defaultConfig());

// Tier 1: Domain Dashboards (Single Path)
const funnel = await client.relevance.fashionDashFunnelV1({
  input: {
    dataset: "demo-fashion",
    params: {
      minYearMonth: "2026-01",
      maxYearMonth: "2026-12",
    }
  },
  partitions: {
    storeId: "store_soho"
  }
});
console.log("Funnel views:", funnel.results.views);

// Tier 1: Domain ML Recommendations with In-Place Hydration Callback
const myInventoryFilter = async (req, out) => {
  // Hydrate or filter inventory items in-place
  return {
    recId: out.recId,
    showcase: out.candidates.slice(0, 5),
  };
};

const recs = await client.relevance.fashionFbtV1(
  {
    input: {
      dataset: "demo-fashion",
      sessionId: "sess_88291",
      skus: [{ skuId: "SKU_JACKET_01" }]
    },
    partitions: {
      storeId: "store_soho"
    }
  },
  myInventoryFilter
);

// Tier 2: Parallel Multipart Lake Ingestion
await client.ingest.upload({
  dataset: "demo-fashion",
  table: "catalog",
  streams: [fileObj],
});

// Tier 2: Browser PKCE Authentication
await client.auth.login("https://myapp.com/callback");
const user = await client.auth.user();

// Tier 3: Direct Platform REST RPCs
const me = await client.apis.user.authMe();
```
