import { debugLogger } from "../debug/debug.js";
const debug = debugLogger("eventz");
export class Emitter {
  /**
   * @param {Services} services
   */
  constructor(services) {
    this._services = services;
  }
  /**
   * Sends a single unified telemetry event record to the target event table stream.
   * @param {string} eventTable
   * @param {Object} evt
   * @param {ServiceOptions} [serviceOptions]
   */
  async emitTableEvent(eventTable, evt, serviceOptions) {
    if (!eventTable || eventTable === "none") return;
    const dataset = evt.dataset;
    if (!dataset) return;
    const path = `api/ingest/dataset/${dataset}/stream/${eventTable}`;
    try {
      const invoker = this._services._invoker();
      const opts = {
        labels: {
          token_types: "dataset"
        },
        ...serviceOptions || {}
      };
      const resp = await invoker.invoke({
        method: "POST",
        path,
        json: { data: [evt] },
        opts
      });
      if (resp && resp.status >= 300) {
        debug("telemetry event rejected", { table: eventTable, status: resp.status });
      }
    } catch (err) {
      debug("telemetry event failed", { table: eventTable, error: String(err?.message || err) });
    }
  }
}
