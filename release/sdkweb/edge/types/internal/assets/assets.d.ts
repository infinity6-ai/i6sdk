/**
 * @fileoverview Helpers shared by the services that run on files downloaded from i6 (infer, dash).
 */
export type FileRef = import("../fs/fs.js").FileRef;
/**
 * @typedef {import("../fs/fs.js").FileRef} FileRef
 */
/**
 * @param {Object<string, string>} partitions - Partitions, name -> value.
 * @returns {string} A stable key of the partitions, safe as part of a cache file name (e.g. "store_id%3Ds1-version%3Dv1").
 */
declare function partitionsKey(partitions: Record<string, string>): string;
/**
 * @param {*} partitions - Value to check.
 * @returns {boolean} True if it is an object (not an array) whose values are all strings.
 */
declare function isPartitions(partitions: any): boolean;
/**
 * Brings one remote file to the browser cache, downloading it only if its etag changed.
 * @param {string} name - Name of the cached file.
 * @param {string} url - URL of the file.
 * @param {number} [minPreloadTime] - Optional seconds before triggering a background update check.
 * @param {Function} [beforeRelease] - Optional hook called before releasing the version.
 * @param {HeadersInit} [headers] - Optional HTTP headers.
 * @param {Function} [fetcher] - Optional custom fetcher.
 * @returns {Promise<FileRef>} The cached file.
 */
declare function downloadFile(name: string, url: string, minPreloadTime?: number, beforeRelease?: Function, headers?: HeadersInit, fetcher?: Function): Promise<FileRef>;
export { partitionsKey, isPartitions, downloadFile };
