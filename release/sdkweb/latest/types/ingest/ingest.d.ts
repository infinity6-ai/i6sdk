/**
 * @fileoverview Ingest client for uploading files to the ingestion service.
 */
export type Services = import("../services/services.js").Services;
export type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
export type Partitions = Record<string, string>;
/**
 * @typedef {import("../services/services.js").Services} Services
 * @typedef {import("../invoker/invoker.js").ServiceOptions} ServiceOptions
 */
/**
 * Key-value mapping representing dataset table partition values, except the ingest ID.
 * @typedef {Record<string, string>} Partitions
 */
/**
 * Ingestion file format and compression specification.
 * Matches sdkgo and sdkpy format conventions.
 * @readonly
 * @enum {string}
 */
declare const Format: Readonly<{
    JSONL: "jsonl";
    JSONL_GZIP: "jsonlgz";
}>;
/**
 * Validates the ingest format for browser uploads.
 * Throws if format is missing, unknown, or not JsonlGzip.
 * @param {string} format - The format to validate.
 * @returns {string} The normalized format string ("jsonlgz").
 */
declare function checkFormat(format: string): string;
export type GetUrlParams = {
    /**
     * - Dataset name.
     */
    dataset: string;
    /**
     * - Inbox table name.
     */
    table: string;
    /**
     * - Values for the table partitions, except the ingest id one.
     */
    partitions: Partitions;
    /**
     * - The required ingestion format (Format.JSONL_GZIP).
     */
    format: string;
    /**
     * - Number of presigned upload URLs to request.
     */
    amount?: number;
    /**
     * - Given to the ingestz-get-url API call.
     */
    serviceOptions?: ServiceOptions;
};
export type UploadProgress = {
    /**
     * - Bytes sent so far.
     */
    loaded: number;
    /**
     * - Total bytes to send (the file size when the browser can't tell).
     */
    total: number;
    /**
     * - Progress from 0 to 100.
     */
    percent: number;
};
export type UploadParams = {
    /**
     * - Dataset the file is ingested into.
     */
    dataset: string;
    /**
     * - Inbox table name.
     */
    table: string;
    /**
     * - Values for the table partitions, except the ingest id one.
     */
    partitions: Partitions;
    /**
     * - The single file to upload.
     */
    file: File;
    /**
     * - The required ingestion format (Format.JSONL_GZIP).
     */
    format: string;
    /**
     * - Called as the file is sent.
     */
    onProgress?: (progress: UploadProgress) => void;
    /**
     * - Aborts the upload; the promise then rejects with the signal's reason (an AbortError by default).
     */
    signal?: AbortSignal;
    /**
     * - Content-Type of the PUT. Defaults to the file's own type.
     */
    contentType?: string;
    /**
     * - Given to the ingestz-get-url API call (the PUT to the signed URL needs none).
     */
    serviceOptions?: ServiceOptions;
};
export type UploadResult = {
    /**
     * - Id the server assigned to this ingest.
     */
    ingestId: string;
};
/**
 * Parameters for requesting a signed upload URL from the ingest service.
 * @typedef {Object} GetUrlParams
 * @property {string} dataset - Dataset name.
 * @property {string} table - Inbox table name.
 * @property {Partitions} partitions - Values for the table partitions, except the ingest id one.
 * @property {string} format - The required ingestion format (Format.JSONL_GZIP).
 * @property {number} [amount=1] - Number of presigned upload URLs to request.
 * @property {ServiceOptions} [serviceOptions] - Given to the ingestz-get-url API call.
 */
/**
 * Progress of an upload in flight.
 * @typedef {Object} UploadProgress
 * @property {number} loaded - Bytes sent so far.
 * @property {number} total - Total bytes to send (the file size when the browser can't tell).
 * @property {number} percent - Progress from 0 to 100.
 */
/**
 * Parameters for uploading a single file to the ingest service.
 * @typedef {Object} UploadParams
 * @property {string} dataset - Dataset the file is ingested into.
 * @property {string} table - Inbox table name.
 * @property {Partitions} partitions - Values for the table partitions, except the ingest id one.
 * @property {File} file - The single file to upload.
 * @property {string} format - The required ingestion format (Format.JSONL_GZIP).
 * @property {(progress: UploadProgress) => void} [onProgress] - Called as the file is sent.
 * @property {AbortSignal} [signal] - Aborts the upload; the promise then rejects with the signal's reason (an AbortError by default).
 * @property {string} [contentType] - Content-Type of the PUT. Defaults to the file's own type.
 * @property {ServiceOptions} [serviceOptions] - Given to the ingestz-get-url API call (the PUT to the signed URL needs none).
 */
/**
 * Result of a successful upload.
 * @typedef {Object} UploadResult
 * @property {string} ingestId - Id the server assigned to this ingest.
 */
/**
 * Client for handling file uploads to the ingest service.
 */
declare class Ingest {
    #private;
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * Constructs an Ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Asks ingestz for a signed upload URL (ingestz-get-url API) and uploads a single file to it.
     * @param {UploadParams} params - Upload parameters.
     * @returns {Promise<UploadResult>} Resolves with the ingest id on a successful upload.
     */
    upload({ dataset, table, partitions, file, format, onProgress, signal, contentType, serviceOptions }: UploadParams): Promise<UploadResult>;
    /**
     * Asks ingestz for signed upload URLs (ingestz-get-url API).
     * @param {GetUrlParams} params - Parameters for requesting the upload URL.
     * @returns {Promise<{ingestId: string, urls: string[]}>} The ingest id and the signed PUT URLs.
     */
    getUrl({ dataset, table, partitions, amount, format, serviceOptions }: GetUrlParams): Promise<{
        ingestId: string;
        urls: string[];
    }>;
    /**
     * Gets signed PUT URLs from the ingestz-get-url API.
     * @private
     * @param {GetUrlParams} params - Parameters for requesting the upload URL.
     * @returns {Promise<{ingestId: string, urls: string[]}>} The ingest id and the signed PUT URLs.
     */
    private #getUrl;
    /**
     * Uploads a file to a signed PUT URL using XMLHttpRequest (fetch has no upload progress).
     * @private
     * @param {string} signedPutUrl - The signed URL to PUT the file to.
     * @param {File} file - The file to upload.
     * @param {Pick<UploadParams, "onProgress"|"signal"|"contentType">} opts
     * @returns {Promise<void>} Resolves on a successful upload, rejects on network or HTTP error or abort.
     */
    private #put;
}
export { Ingest, Format, checkFormat };
