# i6sdkpy - Official Infinity6 Python SDK

Lightweight, high-performance Python SDK for the Infinity6 platform.

## Features

- **Minimal Runtime Dependencies**: Built for Python $\ge 3.10$ with minimal external dependencies (`cryptography` for Ed25519 request signing).
- **Strictly Typed**: Includes PEP 561 `py.typed` marker and TypedDict schemas for full IDE autocompletion and type checking (`mypy`, `pyright`).
- **Complete Platform Coverage**: Authentication, token management, data ingestion, ML model inference, and analytics dashboards.
- **Pluggable Transport**: Standard `urllib.request` out of the box, with support for custom fetcher adapters (`httpx`, `aiohttp`, `requests`).

## Installation

### Pre-built Wheels (GitHub Releases)

Pre-built wheels and source distributions are hosted directly on GitHub Releases:

```bash
# Specific pinned version release
pip install "https://github.com/infinity6-ai/i6sdk/releases/download/v0.0.51/i6sdkpy-0.0.51-py3-none-any.whl"

# Latest official release
pip install --upgrade "https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6sdkpy-latest-py3-none-any.whl"

# Edge preview build (continuous development build)
pip install --upgrade "https://github.com/infinity6-ai/i6sdk/releases/download/edge/i6sdkpy-edge-py3-none-any.whl"
```

To pin in `requirements.txt`:
```text
# Pin to latest stable:
i6sdkpy @ https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6sdkpy-latest-py3-none-any.whl

# Or pin to an exact immutable version:
# i6sdkpy @ https://github.com/infinity6-ai/i6sdk/releases/download/v0.0.51/i6sdkpy-0.0.51-py3-none-any.whl
```

### From Git Repository

```bash
# Specific version tag or branch
pip install "git+https://github.com/infinity6-ai/i6sdk.git@v0.0.48#subdirectory=sdkpy"
pip install --upgrade "git+https://github.com/infinity6-ai/i6sdk.git@next#subdirectory=sdkpy"
```

### Local Development

Inside the cloned mono-repo:
```bash
pip install -e sdkpy
```

## Quick Start

```python
from i6sdkpy import Sdk, default_config

# Initialize client using default production presets
sdk = Sdk(default_config())

# Call product workflows
resp = sdk.relevance.fashion_fbt_v1(req={...})

# Or call low-level API endpoints
resp = sdk.apis.dataset.list_datasets()
if resp.ok:
    data = resp.parse()
    print("Datasets:", data)
else:
    print("Error:", resp.error)
```

## Architecture

The Python SDK mirrors the architecture of the Infinity6 TypeScript/Web SDK, structured into a clean single-path client:

- **Aggregated SDK Client**:
  - `client.relevance`: First-class product workflows (`client.relevance.fashion_fbt_v1`, `fashion_dash_funnel_v1`, etc.).
  - `client.ingest`: High-throughput parallel multipart chunked lake ingestion (`client.ingest.upload(...)`).
  - `client.auth`: PKCE OAuth, device code authentication, and token management (`client.auth()`).
  - `client.tokens`: Token cache and scoped attenuation (`client.tokens()`).
  - `client.apis`: Auto-generated, type-safe API catalog for every platform service (`client.apis.dataset`, `client.apis.user`, etc.).
  - Internal execution engines (`_dash`, `_infer`, `_invoker`, `_fs`, `_downloader`) are privatized.
- **Granular Per-Endpoint Modules (`sdkapis.apis.<group>.<endpoint>`)**:
  - Direct individual endpoint execution via `call(services, req=..., opts=...)` and sample generation via `sample()`.
  - Group packages (`sdkapis.apis.<group>`) providing `<Group>Apis` and `<Group>ApiSamples`.
- **Granular Per-Workflow Modules (`sdkapis.sdkfuncs.<group>.<workflow>`)**:
  - Direct workflow execution via `call(services, req=..., opts=...)` and sample generation via `sample()`.
  - Group packages (`sdkapis.sdkfuncs.<group>`) providing `<Group>Funcs` and `<Group>FuncSamples`.
- **Core Utilities**:
  - `bitmapz`: Compact variable-length bitmask operations, serialization, and deserialization.
  - `Grants`: Permission bitmasks (`System`, `Admin`, `Write`, `Read`, `All`).
