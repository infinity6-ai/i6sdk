# Infinity6 CLI (`i6`)

The official standalone command-line client for Infinity6 platform services, APIs, analytical engines, and ML workflows.

[![Status](https://img.shields.io/badge/status-active-success.svg)]()
[![Go Version](https://img.shields.io/badge/go-%3E%3D1.24-blue.svg)](https://golang.org)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

---

## Features

* **Zero CGO Dependencies**: 100% static, CGO-free pure Go binaries for Linux, macOS (Apple Silicon & Intel), and Windows.
* **Firewall-Proof Distribution**: Automated downloads via base64 text streams that effortlessly pass through enterprise security proxies.
* **Multi-Tenant Profile Engine**: Isolated configuration profiles (`main`, `sandbox`, custom) with secure local SQLite token stores (`tokens.db`, mode `0600`) and zero-disk CI/CD execution (`I6_CLI_CONFIG_JSON`).
* **Complete Platform Coverage**:
  * **Auth & Tokens**: OAuth Device Code browser login, JWT inspection, Ed25519 robot key generation and request signing (`X-I6-Signature`).
  * **Data Lake & Ingestion**: Direct lake table browsing, multi-stream parallel file uploads with live TTY progress bars, and batch validation summaries.
  * **Pipelines & Scheduling**: Pipeline execution triggering, step timing diagnostics, and recurring scheduler management.
  * **Analytics & Scoring**: Cached analytical SQLite querying (`i6 dash`) and 3-step recommendation scoring pipelines (`i6 infer`).
  * **Product Workflows & APIs**: Zero-codegen dynamic execution for product domain workflows (`i6 product`) and platform RPC endpoints (`i6 apis`) with automatic JSDoc code generation.
* **In-Place Self-Updating**: Built-in `i6 update` command supporting stable (`latest`) and development (`edge`) channels with cryptographic SHA256 verification.

---

## Installation

### 1. One-Line Installer (Linux & macOS)

Installs the latest official release to `/usr/local/bin` (or `~/.local/bin` if non-root):

```bash
curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh
```

#### Custom Installation Directory:
```bash
# Via environment variable:
curl -fsSL https://sdk.lp.infinity6.ai/install.sh | INSTALL_DIR=~/.local/bin sh

# Via script arguments:
curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh -s -- /opt/bin

# Install cutting-edge development build:
curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh -s -- --channel edge
```

### 2. Manual Binary Download (All Platforms)

Download pre-compiled static archives directly from GitHub Releases:

| Platform | Direct Download Link | Format |
| :--- | :--- | :--- |
| **Linux (x86_64)** | [i6-linux-amd64.tar.gz](https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6-linux-amd64.tar.gz) | `.tar.gz` |
| **Linux (ARM64)** | [i6-linux-arm64.tar.gz](https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6-linux-arm64.tar.gz) | `.tar.gz` |
| **macOS (Apple Silicon)** | [i6-darwin-arm64.tar.gz](https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6-darwin-arm64.tar.gz) | `.tar.gz` |
| **macOS (Intel)** | [i6-darwin-amd64.tar.gz](https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6-darwin-amd64.tar.gz) | `.tar.gz` |
| **Windows (x86_64)** | [i6-windows-amd64.zip](https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6-windows-amd64.zip) | `.zip` (`i6.exe`) |

*(For environments blocking binary archives, append `.base64.txt` to any URL above, e.g. `i6-linux-amd64.tar.gz.base64.txt`).*

---

## 30-Second Quickstart

```bash
# 1. Initialize configuration for production or sandbox:
$ i6 config init --box sandbox --default-dataset my-dataset

# 2. Authenticate your terminal session via browser:
$ i6 auth login

# 3. Check session and identity status:
$ i6 auth status

# 4. Run an analytical dashboard query:
$ i6 dash query coverage --partitions "store_id=1"

# 5. Execute an ML recommendation pipeline:
$ i6 infer run relevance-fashion-fbt --partitions "store_id=1&version=v1" --skus "SKU-100"
```

---

## Configuration & Profile Engine (`i6 config`)

Profiles isolate service URLs, tokens, and default settings under `~/.config/i6/<profile>/`:

```bash
# List all configured profiles:
$ i6 config list

# Show active profile settings and resolved endpoint URLs:
$ i6 config show

# Initialize a new profile with preset service URLs:
$ i6 -p staging config init --box staging --default-dataset ecommerce-staging

# Set individual configuration keys:
$ i6 config set default_dataset my-production-dataset
$ i6 config set userz_url https://custom-auth.example.com
```

### Zero-Disk CI/CD Execution
For stateless CI/CD runners or serverless environments, inject configuration and credentials purely via environment variables with zero disk I/O:

```bash
export I6_CLI_CONFIG_JSON='{
  "userz_url": "https://userz.app.rs.infinity6.ai",
  "decsuite_url": "https://decsuite.app.rs.infinity6.ai",
  "default_dataset": "prod-lake"
}'
i6 dash query coverage --partitions "store_id=1"
```

---

## Authentication & Tokens (`i6 auth`, `i6 tokens`)

### User Session
```bash
# Log in via OAuth Device Code flow:
$ i6 auth login

# Display authenticated user identity and token expiration:
$ i6 auth status

# Print raw Bearer token for piping into curl:
$ curl -H "Authorization: Bearer $(i6 tokens user expose)" https://userz.app.rs.infinity6.ai/api/userz/auth/me

# Log out and purge stored user tokens:
$ i6 auth logout
```

### Machine Robot Keys & Request Signing
Server-side Ed25519 machine keys for automated data pipelines:

```bash
# List registered robot keys for the dataset:
$ i6 dataset keys list --dataset my-dataset

# Generate and register a new machine robot key on the server (saves private key to profile):
$ i6 dataset keys create --dataset my-dataset --solution relevance --annotation "Nightly ETL" --save

# Sign an HTTP request with Ed25519 (emits standard X-I6-Signature header):
$ i6 dataset keys reqsign --dataset my-dataset --method POST --path "/api/ingest/upload" --body @payload.json
```

---

## Data Lake & Ingestion (`i6 dataset`, `i6 ingest`)

### Exploring the Lake
```bash
# List accessible datasets:
$ i6 dataset list

# Describe dataset metadata and active solutions:
$ i6 dataset get --dataset my-dataset

# List tables and partitions in the data lake:
$ i6 dataset table list --dataset my-dataset "i6tb://results.relevance-fashion-store-dash"

# Describe schema of a specific table:
$ i6 dataset table get "i6tb://results.relevance-fashion-store-dash" --dataset my-dataset
```

### High-Volume Chunked Ingestion
Upload large CSV, JSON, or Parquet files in parallel with multi-stream progress bars:

```bash
# Upload files concurrently to table inbox:
$ i6 ingest upload catalog-items ./data/*.ndjson \
    --dataset my-dataset \
    --partitions "store_id=1" \
    --workers 8 \
    --ingest-id-out ./last_ingest_id.txt

# Inspect batch lake validation summary:
$ i6 ingest summary catalog-items --dataset my-dataset --partitions "store_id=1"
```

---

## Pipeline Orchestration (`i6 pipe`)

Trigger and track analytical and machine learning pipelines:

```bash
# List recent pipeline runs:
$ i6 pipe list --dataset my-dataset --limit 5

# Trigger batch ingestion processing for newly uploaded data:
$ i6 pipe start batch-ingest --table catalog-items --ingest-id "ingest-123" --dataset my-dataset

# Trigger main ML training and recommendation generation:
$ i6 pipe start main --dataset my-dataset

# Inspect step execution timings and error diagnostics for a run:
$ i6 pipe get "pipe-run-456" --dataset my-dataset

# Manage automated recurring schedules:
$ i6 pipe scheduler activate main --dataset my-dataset
$ i6 pipe scheduler deactivate main --dataset my-dataset
```

---

## Analytics & ML Scoring (`i6 dash`, `i6 infer`)

### Analytical Queries (`i6 dash`)
Queries cached SQLite databases computed by the data lake:

```bash
# List supported analytical named queries:
$ i6 dash list

# Execute a query with table output:
$ i6 dash query coverage --dataset my-dataset --partitions "store_id=1"

# Filter by month range and emit raw JSON:
$ i6 dash query funnel \
    --dataset my-dataset \
    --partitions "store_id=1" \
    --min-month 2026-01 \
    --max-month 2026-11 \
    --format json | jq .
```

### Interactive Inference (`i6 infer`)
Executes the full 3-step recommendation pipeline (candidate generation $\rightarrow$ remote TensorFlow scoring $\rightarrow$ hydration):

```bash
# Infer frequently bought together items for a shopping cart:
$ i6 infer run relevance-fashion-fbt \
    --dataset my-dataset \
    --partitions "store_id=1&version=v1" \
    --skus "SKU-748,SKU-990" \
    --limit 5
```

---

## Product Workflows & Platform APIs (`i6 product`, `i6 apis`)

Zero-codegen introspection and execution for product workflows and RPC endpoints.

### Product Domain Workflows (`i6 product`)
```bash
# Catalog registered product workflows:
$ i6 product list

# Inspect workflow signature, parameter schemas, and JSDoc specification:
$ i6 product relevance fashion-fbt describe

# Generate sample request payload:
$ i6 product relevance fashion-fbt sample

# Execute a product workflow:
$ i6 product relevance fashion-fbt call \
    --dataset my-dataset \
    --partitions "store_id=1&version=v1" \
    --input '{"skus": [{"sku_id": "748"}]}' \
    --format json
```

### Platform RPC Reflection (`i6 apis`)
Directly invoke any of the 55+ platform HTTP endpoints with automatic credential injection:

```bash
# List all registered platform APIs:
$ i6 apis list --service decsuite

# Inspect HTTP method, path, parameter schemas, and JSDoc contract:
$ i6 apis describe dsz-dataset-solutions

# Dynamically invoke an API:
$ i6 apis call dsz-dataset-solutions --dataset my-dataset --format json | jq .
```

---

## Self-Updating (`i6 update`)

Keep your CLI up to date directly from the CDN with automatic in-place atomic swapping:

```bash
# Check for updates without modifying files:
$ i6 update check

# Update to the latest stable release:
$ i6 update do

# Switch to the cutting-edge development build:
$ i6 update do --target-version edge

# Force re-installation of the current version:
$ i6 update do --force
```

---

## Automation & Scripting

### Output Formats (`--format`)
Every command supports uniform formatting options:

| Flag | Description |
| :--- | :--- |
| `--format table` | Human-readable ANSI table (default for interactive terminals). |
| `--format tsv` | Tab-separated values, ideal for `awk`, `cut`, or shell loops. |
| `--format json` | Structured JSON payload for piping into `jq`. |
| `--format quiet` | Raw ID values, ideal for `xargs` (e.g. `i6 dataset list --format quiet`). |
| `--format raw` | Unmodified server response payload. |

### Deterministic Exit Codes
Scripts can reliably inspect exit codes for error handling:

* `0` (`Success`): Command completed successfully.
* `1` (`General`): General unhandled error.
* `2` (`Usage`): Command syntax error or missing required flag.
* `3` (`Auth`): Authentication required or expired token.
* `4` (`Permission`): Insufficient permissions or dataset grant denied.
* `5` (`NotFound`): Resource, model, or dataset not found.
* `6` (`Conflict`): Resource collision or concurrent conflict.
* `7` (`Timeout`): Network timeout or context deadline exceeded.

### HTTP Inspection & Request Trace Dumping (`I6_CLI_HTTP_TRACE_DIR`, `I6_CLI_HTTP_EXEC`, `I6_CLI_HTTP_LOG`)

Every HTTP API request dispatched by the CLI can be transparently executed through an external command-line tool (default: `curl`), logged structured to stderr/collector, or dumped to runnable shell scripts for immediate debugging, replay, or sharing:

```bash
# Enable structured logging for all outbound HTTP requests:
$ I6_CLI_HTTP_LOG=true i6 auth status

# Dump reproducible curl scripts into /tmp/dump:
$ I6_CLI_HTTP_TRACE_DIR=/tmp/dump i6 apis call dsz-dataset-solutions --dataset my-dataset
$ ls /tmp/dump/
dump-20261130-decsuite-api-dsz-dataset-solutions.sh
$ /tmp/dump/dump-*.sh   # Replay the exact HTTP transaction directly with curl

# Override external HTTP binary (e.g. curl-impersonate, custom wrapper):
$ I6_CLI_HTTP_EXEC=curl-impersonate I6_CLI_HTTP_TRACE_DIR=/tmp/dump i6 auth status
```

When body payloads are present, they are saved alongside as `.payload` files and passed via `--data-binary @...`.
*(Note: Multi-megabyte binary file uploads to GCS presigned URLs bypass script dumping and stream directly via native Go).*

### Shell Completion

The `i6` CLI includes native autocompletion for `bash`, `zsh`, `fish`, and `powershell` out of the box.

#### Quick Test (Current Shell Session)
```bash
# Bash:
$ source <(i6 completion bash)

# Zsh:
$ source <(i6 completion zsh)

# Fish:
$ i6 completion fish | source

# PowerShell:
PS> i6 completion powershell | Out-String | Invoke-Expression
```

#### Persistent Setup (Loaded on Every Terminal Startup)

* **Bash**:
  ```bash
  # Linux:
  $ i6 completion bash | sudo tee /etc/bash_completion.d/i6 > /dev/null

  # macOS (with Homebrew bash-completion):
  $ i6 completion bash > $(brew --prefix)/etc/bash_completion.d/i6

  # Or user-level ~/.bashrc:
  $ echo 'source <(i6 completion bash)' >> ~/.bashrc
  ```

* **Zsh**:
  ```bash
  # If ~/.zfunc is in your $fpath:
  $ mkdir -p ~/.zfunc
  $ i6 completion zsh > ~/.zfunc/_i6
  $ echo 'fpath=(~/.zfunc $fpath)' >> ~/.zshrc
  $ echo 'autoload -U compinit && compinit' >> ~/.zshrc

  # Or simple evaluation in ~/.zshrc:
  $ echo 'source <(i6 completion zsh)' >> ~/.zshrc
  ```

* **Fish**:
  ```bash
  $ mkdir -p ~/.config/fish/completions
  $ i6 completion fish > ~/.config/fish/completions/i6.fish
  ```

* **PowerShell**:
  ```powershell
  # Add to PowerShell Profile:
  Add-Content $PROFILE "i6 completion powershell | Out-String | Invoke-Expression"
  ```
