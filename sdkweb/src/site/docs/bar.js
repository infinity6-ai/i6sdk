// bar.js — SDK config bar and account box. Creates window.sdk for the page.

const STORAGE_KEY = "i6_docs_sdk_config";

// Docs root (where callback.html lives), from this script's own URL so it
// is right on nested pages like /apis/x.html too.
const DOCS_ROOT_URL = new URL(".", (document.currentScript && document.currentScript.src) || window.location.href).href;

// The docs run with the SDK defaults (app, servUrls); only the sign-in
// callback points at this site.
function docsDefaults() {
  return { userExchangeCallbackUrl: new URL("callback.html", DOCS_ROOT_URL).href };
}

// The saved overrides on top of the docs defaults. Also used by callback.html.
function getSavedSdkConfig() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    console.warn("Failed to load saved SDK config:", e);
  }
  return { ...docsDefaults(), ...saved };
}

// Saves only the top-level keys that differ from the defaults, so SDK
// defaults are never frozen into localStorage.
function saveSdkConfig(edited) {
  const base = new I6Sdk(docsDefaults()).config();
  const overrides = Object.fromEntries(
    Object.entries(edited).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k]))
  );
  if (Object.keys(overrides).length > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function previewCode(config) {
  const lines = ["const sdk = new I6Sdk({", `  app: ${JSON.stringify(config.app || "default")},`];
  if (config.servUrls) {
    lines.push("  servUrls: {");
    for (const [k, v] of Object.entries(config.servUrls)) {
      lines.push(`    ${k}: ${JSON.stringify(v)},`);
    }
    lines.push("  },");
  }
  if (config.userExchangeCallbackUrl) {
    lines.push(`  userExchangeCallbackUrl: ${JSON.stringify(config.userExchangeCallbackUrl)},`);
  }
  lines.push("})");
  return lines.join("\n");
}

// Creates window.sdk from the saved config and shows what it runs with
// (the SDK defaults merged with the saved config).
function applyConfig() {
  window.sdk = new I6Sdk(getSavedSdkConfig());
  const config = window.sdk.config();
  const services = Object.keys(config.servUrls || {}).length;
  document.getElementById("sdk-config-preview").textContent = previewCode(config);
  document.getElementById("sdk-config-summary").textContent =
    `new I6Sdk({ app: ${JSON.stringify(config.app || "default")}` + (services ? `, ${services} servUrls` : "") + " })";
  document.getElementById("btn-reset-config").style.display = localStorage.getItem(STORAGE_KEY) === null ? "none" : "inline-block";
  updateAccountUI(window.sdk);
}

async function updateAccountUI(sdk) {
  const label = document.getElementById("account-label");
  const userId = document.getElementById("account-user-id");
  const authBtn = document.getElementById("btn-auth");

  let token = null;
  try {
    token = sdk.auth().getUserToken();
  } catch (err) {
    console.warn("Auth check failed:", err);
  }
  userId.textContent = token?.user_id || "";
  userId.hidden = !token?.user_access_token || !token.user_id;
  if (token?.user_access_token) {
    label.textContent = "Signed in";
    authBtn.textContent = "Sign out";
    authBtn.onclick = async () => {
      try {
        // Clears the tokens and navigates back to this page.
        await sdk.auth().logout(window.location.href);
      } catch (err) {
        console.warn("Logout call failed, clearing local tokens:", err);
        sdk.auth().clearTokens();
        window.location.reload();
      }
    };
    try {
      const u = await sdk.auth().user();
      label.textContent = u?.email_redacted || label.textContent;
    } catch (e) {
      console.warn("Could not load signed-in user:", e);
    }
    return;
  }

  label.textContent = "Not signed in";
  authBtn.textContent = "Sign in";
  authBtn.onclick = async () => {
    try {
      await sdk.auth().requireUser();
    } catch (err) {
      alert("Sign in failed: " + (err.message || err));
    }
  };
}

function initBar() {
  if (!document.getElementById("top-bar")) return; // callback.html only needs getSavedSdkConfig
  applyConfig();

  // Config editor: the full config the SDK runs with, as JSON.
  const dialog = document.getElementById("config-dialog");
  const textarea = document.getElementById("config-json");
  const error = document.getElementById("config-error");
  document.getElementById("btn-edit-config").onclick = () => {
    textarea.value = JSON.stringify(window.sdk.config(), null, 2);
    error.textContent = "";
    dialog.showModal();
  };
  document.getElementById("btn-save-config").onclick = (e) => {
    try {
      saveSdkConfig(JSON.parse(textarea.value));
    } catch (err) {
      e.preventDefault(); // keep the dialog open
      error.textContent = "Invalid JSON: " + err.message;
      return;
    }
    applyConfig();
  };
  const help = document.getElementById("help-dialog");
  document.getElementById("btn-help").onclick = () => help.showModal();
  document.getElementById("btn-reset-config").onclick = () => {
    localStorage.removeItem(STORAGE_KEY);
    applyConfig();
  };

  // Close the config dropdown on outside click or Escape.
  const details = document.getElementById("sdk-config-details");
  document.addEventListener("click", (e) => {
    if (details.open && !details.contains(e.target)) details.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") details.open = false;
  });
}

initBar();
