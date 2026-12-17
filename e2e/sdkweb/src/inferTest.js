/**
 * Inference E2E test runner for relevance fashion-fbt workflow in sdkweb.
 */

import { createE2eClient } from './client.js';

export async function runInferTest(opts = {}) {
  const profile = opts.profile || process.env.I6_CLI_CONFIG_PROFILE || 'sandbox';
  const dataset = opts.dataset || 'dectest';
  const storeId = opts.storeId || '1';
  const version = opts.version || 'v1';

  let paramsObj = { skus: [{ sku_id: '748' }] };
  if (typeof opts.params === 'string') {
    try {
      paramsObj = JSON.parse(opts.params);
    } catch (e) {
      paramsObj = { skus: [{ sku_id: '748' }] };
    }
  } else if (opts.params) {
    paramsObj = opts.params;
  }

  const sdk = createE2eClient(profile);

  const req = {
    input: {
      dataset,
    },
    partitions: {
      store_id: String(storeId),
      version: String(version),
    },
    params: paramsObj,
  };

  console.log(
    `Invoking sdk.product.relevance.fashionFbtV1 (profile: ${profile}, dataset: ${dataset}, store_id: ${storeId}, version: ${version})...`
  );

  const result = await sdk.product.relevance.fashionFbtV1(req);

  if (opts.format === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(result);
  }

  return result;
}
