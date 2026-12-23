/**
 * @fileoverview Cache management client.
 */
/**
 * Cache client providing operations over the local browser OPFS cache store.
 */
declare class Cache {
    /**
     * Unconditionally removes all cached assets across all datasets from the OPFS store.
     * @returns {Promise<void>}
     */
    wipe(): Promise<void>;
}
export { Cache };
