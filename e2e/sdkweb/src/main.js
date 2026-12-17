#!/usr/bin/env node

/**
 * CLI entry point for sdkweb E2E tests.
 */

import { runInferTest } from './inferTest.js';

function parseArgs(args) {
  const parsed = {
    command: 'infer_test',
    profile: process.env.I6_CLI_CONFIG_PROFILE || 'sandbox',
    dataset: 'dectest',
    storeId: '1',
    version: 'v1',
    params: '{"skus": [{"sku_id": "748"}]}',
    format: 'json',
  };

  let i = 0;
  if (args.length > 0 && !args[0].startsWith('-')) {
    parsed.command = args[0];
    i = 1;
  }

  while (i < args.length) {
    const arg = args[i];
    if (arg === '--profile' || arg === '-p') {
      parsed.profile = args[++i];
    } else if (arg === '--dataset' || arg === '-d') {
      parsed.dataset = args[++i];
    } else if (arg === '--store-id') {
      parsed.storeId = args[++i];
    } else if (arg === '--version') {
      parsed.version = args[++i];
    } else if (arg === '--params-json') {
      parsed.params = args[++i];
    } else if (arg === '--format') {
      parsed.format = args[++i];
    } else if (arg === '--help' || arg === '-h') {
      console.log(`Usage: node main.js [command] [options]

Commands:
  infer_test            Run relevance fashion-fbt inference test (default)

Options:
  --profile, -p <name>  Profile to use (default: $I6_CLI_CONFIG_PROFILE or 'sandbox')
  --dataset, -d <name>  Target dataset (default: 'dectest')
  --store-id <id>       Partition store_id (default: '1')
  --version <ver>       Partition version (default: 'v1')
  --params-json <json>  Inference parameters JSON string
  --format <fmt>        Output format ('json' or 'raw', default: 'json')
  --help, -h            Show this help message
`);
      process.exit(0);
    }
    i++;
  }

  return parsed;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.command === 'infer_test') {
    await runInferTest(args);
  } else {
    console.error(`Unknown command: ${args.command}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
