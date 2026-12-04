import * as authMeV1Module from "./authMeV1.js";
import * as authSignInV1Module from "./authSignInV1.js";
import * as authSignOutV1Module from "./authSignOutV1.js";
import * as authSignUpV1Module from "./authSignUpV1.js";
export class AuthFuncSamples {
  authMeV1() {
    return authMeV1Module.sample();
  }
  authSignInV1() {
    return authSignInV1Module.sample();
  }
  authSignOutV1() {
    return authSignOutV1Module.sample();
  }
  authSignUpV1() {
    return authSignUpV1Module.sample();
  }
}
export class AuthFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new AuthFuncSamples();
  }
  async authMeV1(req, opts) {
    return authMeV1Module.call(this._services, req, opts);
  }
  async authSignInV1(req, opts) {
    return authSignInV1Module.call(this._services, req, opts);
  }
  async authSignOutV1(req, opts) {
    return authSignOutV1Module.call(this._services, req, opts);
  }
  async authSignUpV1(req, opts) {
    return authSignUpV1Module.call(this._services, req, opts);
  }
}
