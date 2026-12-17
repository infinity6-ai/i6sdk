/**
 * Browser-side test runner for sdkweb relevance fashion-fbt inference with live HTTP request logging.
 */

// Install live HTTP request interceptor
if (!window.__e2eLoggingInstalled) {
  window.__e2eLoggingInstalled = true;
  const originalFetch = window.fetch;

  window.fetch = async (...args) => {
    let url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || String(args[0]));
    
    // Do not log internal logging calls or controller heartbeats
    if (url.includes('/api/e2e/log') || url.includes('/api/brwjs/')) {
      return originalFetch(...args);
    }

    const method = (args[1]?.method || args[0]?.method || 'GET').toUpperCase();
    const start = performance.now();

    // Notify request start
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

      // Notify response completion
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

      // Notify request failure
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

async function runInfer(
  profile,
  tokensJson,
  configJson,
  dataset,
  storeId,
  version,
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

  let paramsObj = { skus: [{ sku_id: '748' }] };
  try {
    paramsObj = JSON.parse(paramsJson);
  } catch (_) {}

  const req = {
    input: { dataset },
    partitions: { store_id: storeId, version },
    params: paramsObj,
  };

  return await sdk.product.relevance.fashionFbtV1(req);
}
