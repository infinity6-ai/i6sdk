# Infinity6 Python SDK Feature Tree (`CLIENT_TREE.md`)

This document outlines the complete feature tree and operational access paths available from the root `client` (`Sdk`) in `sdkpy`.

## 1. Client Feature Tree

```
client (from i6sdkpy import create_client; client = create_client())
│
├─── 1. DOMAIN WORKFLOWS (Product Capabilities)
│    │
│    └── .relevance ───────────────► Relevance Product Workflows (RelevanceFuncs)
│        │   # Analytical Dashboards:
│        ├── .fashion_dash_funnel_v1(req, opts)
│        ├── .fashion_dash_attached_revenue_v1(req, opts)
│        ├── .fashion_dash_coverage_v1(req, opts)
│        ├── .fashion_dash_display_metrics_status_v1(req, opts)
│        ├── .fashion_dash_impacted_metrics_by_showcase_category_v1(req, opts)
│        ├── .fashion_dash_impacted_metrics_by_sku_v1(req, opts)
│        ├── .fashion_dash_list_showcase_categories_v1(req, opts)
│        │
│        │   # ML Recommendation Pipelines (with in-place hydration callback):
│        ├── .fashion_fbt_v1(req, select_results=..., opts=...)
│        │
│        └── .samples ─────────────► Pre-filled request template dictionaries
│            ├── .fashion_dash_funnel_v1()
│            └── .fashion_fbt_v1()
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
└─── 4. CONFIG & UTILITIES
     ├── .config() ────────────────► Get active SdkConfig
     └── .set_config({...}) ───────► Overwrite config (urls, storage, timeouts)

[Private Internal Engines: client._dash, client._infer, client._invoker, client._fs, client._downloader]
```

---

## 2. Code Walkthrough

```python
from i6sdkpy import create_client, Sdk, default_config

# 1. Initialize client using default production presets
client = create_client()

# Tier 1: Domain Dashboards (Single Path)
funnel = client.relevance.fashion_dash_funnel_v1({
    "input": {
        "dataset": "demo-fashion",
        "params": {
            "min_year_month": "2026-01",
            "max_year_month": "2026-12",
        }
    },
    "partitions": {
        "store_id": "store_soho"
    }
})
print("Funnel views:", funnel.results.views)

# Tier 1: Domain ML Recommendations with In-Place Hydration Callback
def my_inventory_filter(req, out):
    # Filter or enrich candidates in-place
    return {
        "rec_id": out.rec_id,
        "showcase": out.candidates[:5],
    }

recs = client.relevance.fashion_fbt_v1(
    req={
        "input": {
            "dataset": "demo-fashion",
            "session_id": "sess_88291",
            "skus": [{"sku_id": "SKU_JACKET_01"}]
        },
        "partitions": {
            "store_id": "store_soho"
        }
    },
    select_results=my_inventory_filter
)

# Tier 2: Parallel Multipart Lake Ingestion
with open("events.jsonl", "rb") as file_obj:
    upload_res = client.ingest.upload(
        dataset="demo-fashion",
        table="catalog",
        streams=[file_obj],
    )

# Tier 2: Auth & Tokens
token = client.auth.get_valid_access_token()
ds_token = client.tokens.get_valid_dataset_access_token("demo-fashion")

# Tier 3: Direct Platform REST RPCs
me = client.apis.user.auth_me()
```
