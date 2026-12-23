/**
 * @fileoverview Telemetry event emitter for data lake streaming ingestion matching sdkgo/internal/eventz.
 */
export type Services = import("../../services/services.js").Services;
export type ServiceOptions = import("../../invoker/invoker.js").ServiceOptions;
/**
 * @typedef {import("../../services/services.js").Services} Services
 * @typedef {import("../../invoker/invoker.js").ServiceOptions} ServiceOptions
 */
export declare class Emitter {
    _services: import("../../services/services.js").Services;
    /**
     * @param {Services} services
     */
    constructor(services: Services);
    /**
     * Sends a single unified telemetry event record to the target event table stream.
     * @param {string} eventTable
     * @param {Object} evt
     * @param {ServiceOptions} [serviceOptions]
     */
    emitTableEvent(eventTable: string, evt: Object, serviceOptions?: ServiceOptions): Promise<void>;
}
