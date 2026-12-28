/**
 * @fileoverview Ingest client for uploading files to the ingestion service.
 */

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
const Format = Object.freeze({
  JSONL: "jsonl",
  JSONL_GZIP: "jsonlgz",
});

/**
 * Validates the ingest format for browser uploads.
 * Throws if format is missing, unknown, or not JsonlGzip.
 * @param {string} format - The format to validate.
 * @returns {string} The normalized format string ("jsonlgz").
 */
function checkFormat(format) {
  if (!format) {
    throw new TypeError("ingest: format is required.");
  }

  const val = String(format).toLowerCase();

  if (val === Format.JSONL) {
    throw new Error(
      "ingest: format 'jsonl' is not supported in sdkweb. " +
      "Browser uploads require pre-compressed files using 'jsonlgz' (Format.JSONL_GZIP)."
    );
  }

  if (val !== Format.JSONL_GZIP) {
    throw new TypeError(`ingest: unknown format '${format}'. Expected '${Format.JSONL_GZIP}'.`);
  }

  return Format.JSONL_GZIP;
}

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
class Ingest {
  /**
   * Constructs an Ingest client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
  }

  /**
   * Asks ingestz for a signed upload URL (ingestz-get-url API) and uploads a single file to it.
   * @param {UploadParams} params - Upload parameters.
   * @returns {Promise<UploadResult>} Resolves with the ingest id on a successful upload.
   */
  async upload({ dataset, table, partitions, file, format, onProgress, signal, contentType, serviceOptions }) {
    if (!(file instanceof File)) {
      throw new TypeError("file must be a single File.");
    }
    signal?.throwIfAborted();

    const resolvedFormat = checkFormat(format);

    const { ingestId, urls } = await this.#getUrl({
      dataset,
      table,
      partitions,
      format: resolvedFormat,
      serviceOptions,
    });
    signal?.throwIfAborted();

    await this.#put(urls[0], file, { onProgress, signal, contentType });
    return { ingestId };
  }

  /**
   * Asks ingestz for signed upload URLs (ingestz-get-url API).
   * @param {GetUrlParams} params - Parameters for requesting the upload URL.
   * @returns {Promise<{ingestId: string, urls: string[]}>} The ingest id and the signed PUT URLs.
   */
  async getUrl({ dataset, table, partitions, amount = 1, format, serviceOptions }) {
    const resolvedFormat = checkFormat(format);
    return this.#getUrl({ dataset, table, partitions, amount, format: resolvedFormat, serviceOptions });
  }

  /**
   * Gets signed PUT URLs from the ingestz-get-url API.
   * @private
   * @param {GetUrlParams} params - Parameters for requesting the upload URL.
   * @returns {Promise<{ingestId: string, urls: string[]}>} The ingest id and the signed PUT URLs.
   */
  async #getUrl({ dataset, table, partitions, amount = 1, format, serviceOptions }) {
    const apisObj = typeof this._services.apis === 'function' ? this._services.apis() : this._services.apis;
    const ingestObj = typeof apisObj.ingest === 'function' ? apisObj.ingest() : apisObj.ingest;
    const getUrlFn = ingestObj?.urlGet
      ? (req, o) => ingestObj.urlGet(req, o)
      : (req, o) => (apisObj.ingestUrlGet || apisObj.ingestzGetUrl)(req, o);
    const resp = await getUrlFn({
      params: { dataset },
      payload: { table, partitions, amount, format },
    }, serviceOptions);
    if (!resp.ok) {
      throw new Error(`Get upload URL failed with status ${resp.status}: ${resp.error?.message ?? ""}`);
    }

    const data = resp.parse();
    const uploads = data?.uploads;
    if (!uploads?.[0]) {
      throw new Error("Get upload URL returned no upload URL.");
    }
    return { ingestId: data.ingest_id, urls: uploads };
  }

  /**
   * Uploads a file to a signed PUT URL using XMLHttpRequest (fetch has no upload progress).
   * @private
   * @param {string} signedPutUrl - The signed URL to PUT the file to.
   * @param {File} file - The file to upload.
   * @param {Pick<UploadParams, "onProgress"|"signal"|"contentType">} opts
   * @returns {Promise<void>} Resolves on a successful upload, rejects on network or HTTP error or abort.
   */
  #put(signedPutUrl, file, { onProgress, signal, contentType }) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abort = () => xhr.abort();
      const abortError = () =>
        signal?.reason ?? new DOMException("Upload aborted.", "AbortError");
      const done = (fn, arg) => {
        signal?.removeEventListener('abort', abort);
        fn(arg);
      };

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          done(resolve);
        } else {
          done(reject, new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
        }
      });

      xhr.addEventListener('error', () => {
        done(reject, new TypeError("Network error occurred during upload."));
      });

      xhr.addEventListener('abort', () => {
        done(reject, abortError());
      });

      if (onProgress) {
        xhr.upload.addEventListener('progress', (e) => {
          const total = e.lengthComputable ? e.total : file.size;
          onProgress({
            loaded: e.loaded,
            total,
            percent: total > 0 ? (e.loaded / total) * 100 : 100,
          });
        });
      }

      xhr.open('PUT', signedPutUrl, true);

      if (contentType) {
        xhr.setRequestHeader('Content-Type', contentType);
      }

      signal?.addEventListener('abort', abort, { once: true });
      xhr.send(file);
    });
  }
}

export { Ingest, Format, checkFormat };
