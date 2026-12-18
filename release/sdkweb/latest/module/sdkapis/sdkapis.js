export function defaultConfig() {
  return {
    urls: {
      decsuite: "https://decsuite.app.rs.infinity6.ai",
      tfinfer: "https://tfinfer.app.lb.infinity6.ai",
      userz: "https://userz.app.rs.infinity6.ai"
    }
  };
}
export function sandboxConfig() {
  return {
    urls: {
      decsuite: "https://decsuite.sandbox.rs.infinity6.ai",
      tfinfer: "https://tfinfer.sandbox.lb.infinity6.ai",
      userz: "https://userz.sandbox.rs.infinity6.ai"
    }
  };
}
export function stagingConfig() {
  return {
    urls: {
      decsuite: "https://decsuite.staging.rs.infinity6.ai",
      tfinfer: "https://tfinfer.staging.lb.infinity6.ai",
      userz: "https://userz.staging.rs.infinity6.ai"
    }
  };
}
export * from "./types/index.js";
export * from "./apis/index.js";
export * from "./sdkfuncs/index.js";
