import * as dashQueryV1Module from "./dashQueryV1.js";
export class DashFuncSamples {
  dashQueryV1() {
    return dashQueryV1Module.sample();
  }
}
export class DashFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new DashFuncSamples();
  }
  async dashQueryV1(req, opts) {
    return dashQueryV1Module.call(this._services, req, opts);
  }
}
