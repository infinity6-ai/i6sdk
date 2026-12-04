import * as authDeviceCodeCreateModule from "./authDeviceCodeCreate.js";
import * as authDeviceTokenCreateModule from "./authDeviceTokenCreate.js";
import * as authExchangeModule from "./authExchange.js";
import * as authGoogleSigninModule from "./authGoogleSignin.js";
import * as authLogoutModule from "./authLogout.js";
import * as authMeGetModule from "./authMeGet.js";
import * as authPasswordResetModule from "./authPasswordReset.js";
import * as authPasswordSigninModule from "./authPasswordSignin.js";
import * as authPasswordSignupModule from "./authPasswordSignup.js";
import * as authRefreshModule from "./authRefresh.js";
import * as confSettingsGetModule from "./confSettingsGet.js";
import * as datasetTokenAccessAttenuateModule from "./datasetTokenAccessAttenuate.js";
import * as datasetTokenAccessCreateModule from "./datasetTokenAccessCreate.js";
import * as datasetTokenRefreshModule from "./datasetTokenRefresh.js";
import * as datasetTokenRefreshCreateModule from "./datasetTokenRefreshCreate.js";
import * as datasetTokenRefreshDeleteModule from "./datasetTokenRefreshDelete.js";
import * as datasetTokenRefreshListModule from "./datasetTokenRefreshList.js";
import * as tokenCheckModule from "./tokenCheck.js";
export class UserApiSamples {
  authDeviceCodeCreate() {
    return authDeviceCodeCreateModule.sample();
  }
  authDeviceTokenCreate() {
    return authDeviceTokenCreateModule.sample();
  }
  authExchange() {
    return authExchangeModule.sample();
  }
  authGoogleSignin() {
    return authGoogleSigninModule.sample();
  }
  authLogout() {
    return authLogoutModule.sample();
  }
  authMeGet() {
    return authMeGetModule.sample();
  }
  authPasswordReset() {
    return authPasswordResetModule.sample();
  }
  authPasswordSignin() {
    return authPasswordSigninModule.sample();
  }
  authPasswordSignup() {
    return authPasswordSignupModule.sample();
  }
  authRefresh() {
    return authRefreshModule.sample();
  }
  confSettingsGet() {
    return confSettingsGetModule.sample();
  }
  datasetTokenAccessAttenuate() {
    return datasetTokenAccessAttenuateModule.sample();
  }
  datasetTokenAccessCreate() {
    return datasetTokenAccessCreateModule.sample();
  }
  datasetTokenRefresh() {
    return datasetTokenRefreshModule.sample();
  }
  datasetTokenRefreshCreate() {
    return datasetTokenRefreshCreateModule.sample();
  }
  datasetTokenRefreshDelete() {
    return datasetTokenRefreshDeleteModule.sample();
  }
  datasetTokenRefreshList() {
    return datasetTokenRefreshListModule.sample();
  }
  tokenCheck() {
    return tokenCheckModule.sample();
  }
}
export class UserApis {
  constructor(services) {
    this._services = services;
    this.samples = new UserApiSamples();
  }
  async authDeviceCodeCreate(req, opts) {
    return authDeviceCodeCreateModule.call(this._services.invoker(), req, opts);
  }
  async authDeviceTokenCreate(req, opts) {
    return authDeviceTokenCreateModule.call(this._services.invoker(), req, opts);
  }
  async authExchange(req, opts) {
    return authExchangeModule.call(this._services.invoker(), req, opts);
  }
  async authGoogleSignin(req, opts) {
    return authGoogleSigninModule.call(this._services.invoker(), req, opts);
  }
  async authLogout(req, opts) {
    return authLogoutModule.call(this._services.invoker(), req, opts);
  }
  async authMeGet(req, opts) {
    return authMeGetModule.call(this._services.invoker(), req, opts);
  }
  async authPasswordReset(req, opts) {
    return authPasswordResetModule.call(this._services.invoker(), req, opts);
  }
  async authPasswordSignin(req, opts) {
    return authPasswordSigninModule.call(this._services.invoker(), req, opts);
  }
  async authPasswordSignup(req, opts) {
    return authPasswordSignupModule.call(this._services.invoker(), req, opts);
  }
  async authRefresh(req, opts) {
    return authRefreshModule.call(this._services.invoker(), req, opts);
  }
  async confSettingsGet(req, opts) {
    return confSettingsGetModule.call(this._services.invoker(), req, opts);
  }
  async datasetTokenAccessAttenuate(req, opts) {
    return datasetTokenAccessAttenuateModule.call(this._services.invoker(), req, opts);
  }
  async datasetTokenAccessCreate(req, opts) {
    return datasetTokenAccessCreateModule.call(this._services.invoker(), req, opts);
  }
  async datasetTokenRefresh(req, opts) {
    return datasetTokenRefreshModule.call(this._services.invoker(), req, opts);
  }
  async datasetTokenRefreshCreate(req, opts) {
    return datasetTokenRefreshCreateModule.call(this._services.invoker(), req, opts);
  }
  async datasetTokenRefreshDelete(req, opts) {
    return datasetTokenRefreshDeleteModule.call(this._services.invoker(), req, opts);
  }
  async datasetTokenRefreshList(req, opts) {
    return datasetTokenRefreshListModule.call(this._services.invoker(), req, opts);
  }
  async tokenCheck(req, opts) {
    return tokenCheckModule.call(this._services.invoker(), req, opts);
  }
}
