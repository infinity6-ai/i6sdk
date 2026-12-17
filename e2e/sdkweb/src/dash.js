/**
 * Browser-side test runner for sdkweb relevance fashion-dash queries with live HTTP request logging.
 */

// Install live HTTP request interceptor
if (!window.__e2eLoggingInstalled) {
  window.__e2eLoggingInstalled = true;
  const originalFetch = window.fetch;

  window.fetch = async (...args) => {
    let url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || String(args[0]));

    if (url.includes('/api/e2e/log') || url.includes('/api/brwjs/')) {
      return originalFetch(...args);
    }

    const method = (args[1]?.method || args[0]?.method || 'GET').toUpperCase();
    const start = performance.now();

    try {
      originalFetch('/api/e2e/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, url }),
      }).catch(() => {});
    } catch (_) {}

    try {
      const resp = await originalFetch(...args);
      const ms = Math.round(performance.now() - start);

      try {
        originalFetch('/api/e2e/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ method, url, status: resp.status, ms }),
        }).catch(() => {});
      } catch (_) {}

      return resp;
    } catch (err) {
      const ms = Math.round(performance.now() - start);

      try {
        originalFetch('/api/e2e/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ method, url, error: err.message, ms }),
        }).catch(() => {});
      } catch (_) {}

      throw err;
    }
  };
}

const DASH_QUERIES = [
  "funnel",
  "attached-revenue",
  "coverage",
  "display-metrics-status",
  "impacted-metrics-by-showcase-category",
  "impacted-metrics-by-sku",
  "list-showcase-categories",
];

async function runDash(
  profile,
  tokensJson,
  configJson,
  dataset,
  storeId,
  query,
  paramsJson
) {
  const { Sdk, sandboxConfig, stagingConfig, defaultConfig } = await import('/src/main/index.js');

  let cfg;
  if (profile === 'sandbox') {
    cfg = sandboxConfig();
  } else if (profile === 'staging') {
    cfg = stagingConfig();
  } else {
    cfg = defaultConfig();
  }

  const servUrls = { ...(cfg.urls || cfg.servUrls || {}) };
  try {
    const c = JSON.parse(configJson || '{}');
    if (c.decsuite_url) servUrls.decsuite = c.decsuite_url;
    if (c.tfinfer_url) servUrls.tfinfer = c.tfinfer_url;
    if (c.userz_url) servUrls.userz = c.userz_url;
  } catch (_) {}

  const sdk = new Sdk({
    ...cfg,
    urls: servUrls,
    servUrls: servUrls,
  });

  try {
    const tokens = JSON.parse(tokensJson || '{}');
    for (const [key, valStr] of Object.entries(tokens)) {
      try {
        const valObj = JSON.parse(valStr);
        if (key === 'i6_user_user_token') {
          sdk.tokens().setUserToken(valObj);
        } else if (key.startsWith('i6_ds:')) {
          sdk.tokens().setDatasetToken(key.slice(6), valObj);
        }
      } catch (_) {}
    }
  } catch (_) {}

  let paramsObj = { min_year_month: '2026-01', max_year_month: '2026-12' };
  try {
    paramsObj = JSON.parse(paramsJson);
  } catch (_) {}

  const rel = sdk.product.relevance;

  const dispatch = {
    "funnel": (req) => rel.fashionDashFunnelV1(req),
    "attached-revenue": (req) => rel.fashionDashAttachedRevenueV1(req),
    "coverage": (req) => rel.fashionDashCoverageV1(req),
    "display-metrics-status": (req) => rel.fashionDashDisplayMetricsStatusV1(req),
    "impacted-metrics-by-showcase-category": (req) => rel.fashionDashImpactedMetricsByShowcaseCategoryV1(req),
    "impacted-metrics-by-sku": (req) => rel.fashionDashImpactedMetricsBySkuV1(req),
    "list-showcase-categories": (req) => rel.fashionDashListShowcaseCategoriesV1(req),
  };

  const targets = (!query || query === "all") ? DASH_QUERIES : [query];
  const combined = {};

  for (const qName of targets) {
    const fn = dispatch[qName];
    if (!fn) throw new Error(`Unknown dash query "${qName}". Supported: ${DASH_QUERIES.join(", ")}, all`);

    const req = {
      input: {
        dataset,
      },
      partitions: {
        store_id: storeId,
      },
    };
    if (qName !== "list-showcase-categories") {
      req.input.params = paramsObj;
    }

    combined[qName] = await fn(req);
  }

  return (!query || query === "all") ? combined : combined[query];
}
