/**
 * @fileoverview Cache management client.
 */

import { fs } from '../internal/fs/fs.js'

/**
 * Cache client providing operations over the local browser OPFS cache store.
 */
class Cache {
  /**
   * Unconditionally removes all cached assets across all datasets from the OPFS store.
   * @returns {Promise<void>}
   */
  async wipe() {
    await fs.wipe()
  }
}

export { Cache };
