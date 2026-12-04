import * as tokensAccessV1Module from "./tokensAccessV1.js";
import * as tokensIngestV1Module from "./tokensIngestV1.js";
export class TokensFuncSamples {
  tokensAccessV1() {
    return tokensAccessV1Module.sample();
  }
  tokensIngestV1() {
    return tokensIngestV1Module.sample();
  }
}
export class TokensFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new TokensFuncSamples();
  }
  async tokensAccessV1(req, opts) {
    return tokensAccessV1Module.call(this._services, req, opts);
  }
  async tokensIngestV1(req, opts) {
    return tokensIngestV1Module.call(this._services, req, opts);
  }
}
