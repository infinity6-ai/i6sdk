import { fs } from "../internal/fs/fs.js";
class Cache {
  /**
   * Unconditionally removes all cached assets across all datasets from the OPFS store.
   * @returns {Promise<void>}
   */
  async wipe() {
    await fs.wipe();
  }
}
export { Cache };
