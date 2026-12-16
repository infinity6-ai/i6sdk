/**
 * @fileoverview Telemetry event emitter for data lake streaming ingestion matching sdkgo/internal/eventz.
 */

/**
 * @typedef {import("../../services/services.js").Services} Services
 * @typedef {import("../../invoker/invoker.js").ServiceOptions} ServiceOptions
 */

export class Emitter {
  /**
   * @param {Services} services
   */
  constructor(services) {
    this._services = services;
  }

  /**
   * Sends an infer_pre_select telemetry event to the target eventApi.
   * @param {string} eventApi
   * @param {Object} opts
   * @param {*} payload
   * @param {ServiceOptions} [serviceOptions]
   */
  async emitPreSelect(eventApi, opts, payload, serviceOptions) {
    return this.emit(eventApi, "infer_pre_select", opts, payload, serviceOptions);
  }

  /**
   * Sends an infer_post_select telemetry event to the target eventApi.
   * @param {string} eventApi
   * @param {Object} opts
   * @param {*} payload
   * @param {ServiceOptions} [serviceOptions]
   */
  async emitPostSelect(eventApi, opts, payload, serviceOptions) {
    return this.emit(eventApi, "infer_post_select", opts, payload, serviceOptions);
  }

  /**
   * Serializes and sends a generic telemetry event envelope matching sdkgo.
   * @param {string} eventApi
   * @param {"infer_pre_select"|"infer_post_select"} kind
   * @param {Object} opts
   * @param {*} payload
   * @param {ServiceOptions} [serviceOptions]
   */
  async emit(eventApi, kind, opts, payload, serviceOptions) {
    if (!eventApi || eventApi === "none") return;

    let apiFn;
    if (typeof this._services.api === "function") {
      try {
        apiFn = this._services.api(eventApi);
      } catch {
        // Fallback
      }
    }
    if (!apiFn) {
      const apis = typeof this._services.apis === "function" ? this._services.apis() : this._services.apis;
      if (typeof apis.api === "function") {
        try {
          apiFn = apis.api(eventApi);
        } catch {
          // Fallback
        }
      }
      if (!apiFn && typeof apis[eventApi] === "function") {
        apiFn = apis[eventApi].bind(apis);
      }
    }

    if (typeof apiFn !== "function") {
      throw new TypeError(`eventz: unrecognized telemetry event api "${eventApi}"`);
    }

    const modelVersion = opts.partitions?.version ?? opts.modelVersion ?? "";

    const eventPayload = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString().split(".")[0] + "Z",
    };
    if (opts.partitions !== undefined) {
      Object.assign(eventPayload, opts.partitions);
      delete eventPayload.partitions;
    }
    if (opts.params !== undefined) {
      eventPayload.params = opts.params;
    }
    eventPayload[kind] = {
      model: {
        id: opts.modelName,
        version: modelVersion,
      },
      payload,
    };

    try {
      await apiFn(
        {
          params: { dataset: opts.dataset },
          payload: {
            data: [eventPayload],
          },
        },
        serviceOptions
      );
    } catch {
      // Telemetry emission is non-fatal matching sdkgo
    }
  }
}
