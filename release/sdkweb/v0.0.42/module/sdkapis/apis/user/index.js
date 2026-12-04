import * as authDeviceCodeModule from "./authDeviceCode.js";
import * as authDeviceTokenModule from "./authDeviceToken.js";
import * as authExchangeModule from "./authExchange.js";
import * as authGoogleModule from "./authGoogle.js";
import * as authLogoutModule from "./authLogout.js";
import * as authMeModule from "./authMe.js";
import * as authPasswordResetModule from "./authPasswordReset.js";
import * as authPasswordSigninModule from "./authPasswordSignin.js";
import * as authPasswordSignupModule from "./authPasswordSignup.js";
import * as authRefreshModule from "./authRefresh.js";
import * as confSettingsModule from "./confSettings.js";
import * as datasetTokenAccessAttenuateModule from "./datasetTokenAccessAttenuate.js";
import * as datasetTokenAccessCreateModule from "./datasetTokenAccessCreate.js";
import * as datasetTokenRefreshModule from "./datasetTokenRefresh.js";
import * as datasetTokenRefreshCreateModule from "./datasetTokenRefreshCreate.js";
import * as datasetTokenRefreshDeleteModule from "./datasetTokenRefreshDelete.js";
import * as datasetTokenRefreshListModule from "./datasetTokenRefreshList.js";
import * as tokenCheckModule from "./tokenCheck.js";
export class UserApiSamples {
  authDeviceCode() {
    return authDeviceCodeModule.sample();
  }
  authDeviceToken() {
    return authDeviceTokenModule.sample();
  }
  authExchange() {
    return authExchangeModule.sample();
  }
  authGoogle() {
    return authGoogleModule.sample();
  }
  authLogout() {
    return authLogoutModule.sample();
  }
  authMe() {
    return authMeModule.sample();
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
  confSettings() {
    return confSettingsModule.sample();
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
  async authDeviceCode(req, opts) {
    return authDeviceCodeModule.call(this._services.invoker(), req, opts);
  }
  async authDeviceToken(req, opts) {
    return authDeviceTokenModule.call(this._services.invoker(), req, opts);
  }
  async authExchange(req, opts) {
    return authExchangeModule.call(this._services.invoker(), req, opts);
  }
  async authGoogle(req, opts) {
    return authGoogleModule.call(this._services.invoker(), req, opts);
  }
  async authLogout(req, opts) {
    return authLogoutModule.call(this._services.invoker(), req, opts);
  }
  async authMe(req, opts) {
    return authMeModule.call(this._services.invoker(), req, opts);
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
  async confSettings(req, opts) {
    return confSettingsModule.call(this._services.invoker(), req, opts);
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
