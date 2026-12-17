/**
 * Profile and client configuration resolution for sdkweb E2E tests.
 */

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

import { Sdk, sandboxConfig, stagingConfig, defaultConfig } from '../../../sdkweb/src/main/index.js';

export function resolveProfileDir(profile) {
  const baseDirEnv = process.env.I6_CONFIG_DIR || process.env.I6_CLI_CONFIG_DIR;
  const baseDir = baseDirEnv
    ? path.resolve(baseDirEnv)
    : path.join(os.homedir(), '.config', 'i6');
  return path.join(baseDir, profile);
}

export function createE2eClient(profile) {
  const activeProfile = profile || process.env.I6_CLI_CONFIG_PROFILE || 'sandbox';
  const profileDir = resolveProfileDir(activeProfile);

  if (!fs.existsSync(profileDir)) {
    throw new Error(`CLI profile directory not found: ${profileDir}`);
  }

  const tokensDb = path.join(profileDir, 'tokens.db');
  if (!fs.existsSync(tokensDb)) {
    throw new Error(`Token storage not found for profile '${activeProfile}': ${tokensDb}`);
  }

  let preset;
  const presetName = activeProfile.toLowerCase();
  if (presetName === 'sandbox') {
    preset = sandboxConfig();
  } else if (presetName === 'staging') {
    preset = stagingConfig();
  } else {
    preset = defaultConfig();
  }

  const servUrls = { ...(preset?.urls || preset?.servUrls || {}) };

  const configJsonPath = path.join(profileDir, 'config.json');
  if (fs.existsSync(configJsonPath)) {
    try {
      const c = JSON.parse(fs.readFileSync(configJsonPath, 'utf-8'));
      if (c.decsuite_url) servUrls.decsuite = c.decsuite_url;
      if (c.tfinfer_url) servUrls.tfinfer = c.tfinfer_url;
      if (c.userz_url) servUrls.userz = c.userz_url;
    } catch (e) {
      console.warn(`Warning: Failed to read ${configJsonPath}:`, e.message);
    }
  }

  const sdk = new Sdk({
    ...preset,
    servUrls,
    urls: servUrls,
  });

  // Load tokens from profile SQLite tokens.db
  try {
    const rawTokens = execFileSync(
      'sqlite3',
      [tokensDb, 'SELECT key, value FROM tokens;'],
      { encoding: 'utf-8' }
    );
    for (const line of rawTokens.trim().split('\n')) {
      if (!line) continue;
      const idx = line.indexOf('|');
      if (idx === -1) continue;
      const key = line.slice(0, idx);
      const valStr = line.slice(idx + 1);
      try {
        const valObj = JSON.parse(valStr);
        if (key === 'i6_user_user_token') {
          sdk.tokens().setUserToken(valObj);
        } else if (key.startsWith('i6_ds:')) {
          const dsName = key.slice(6);
          sdk.tokens().setDatasetToken(dsName, valObj);
        }
      } catch (err) {
        // Skip unparseable tokens
      }
    }
  } catch (err) {
    console.warn(`Warning: Could not read tokens from ${tokensDb}:`, err.message);
  }

  return sdk;
}
