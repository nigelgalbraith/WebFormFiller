// IMPORTS
import "./constants.js";
import { sendBackgroundMessage as send } from "./helpers.js";
import {
  clearWebsiteConfig,
  getForms,
  getLookupFile,
  getLookupSettings,
  getWebsiteConfig,
  hasLookupFiles,
  hasWebsiteConfig,
  loadLookupFiles,
  loadWebsiteConfig
} from "./configManager.js";
import {
  loadWebsiteSettings,
  removeWebsiteSettings,
  saveWebsiteSettings
} from "./storageManager.js";

// CONSTANTS
const {
  BROWSER_MESSAGES,
  BROWSER_SETTINGS,
  FIELD_TYPES,
  STORAGE
} = globalThis.WebFormFillerConstants;


// CONNECTION
/** Disconnects the target associated with this application tab */
export function disconnectWebsite() {
  return send({ type: BROWSER_MESSAGES.TARGET_DISCONNECT });
}


/** Retrieves the current target after background validation */
export async function getConnectedWebsite() {
  const response = await send({ type: BROWSER_MESSAGES.TARGET_GET });
  return response.targetTab ?? null;
}


/** Checks website access before connecting to the configured page */
export async function connectWebsite(active, { automatic = false, request = false } = {}) {
  const websiteConfig = getWebsiteConfig();
  const site = new URL(websiteConfig.url).origin;
  const permission = {
    origins: [site + BROWSER_SETTINGS.HOST_PERMISSION_SUFFIX]
  };
  const granted = request && !automatic
    ? await browser.permissions.request(permission)
    : await browser.permissions.contains(permission);
  if (!active()) return null;
  if (!granted) return { granted, targetTab: null };
  const response = await send({
    type: BROWSER_MESSAGES.TARGET_CONNECT,
    websiteConfig,
    automatic
  });
  if (!active()) return null;
  return { granted, targetTab: response.targetTab ?? null };
}


// DETECTION
/** Finds a remembered website without decrypting its configuration */
export async function detectRememberedWebsite() {
  const { sourceTab } = await send({ type: BROWSER_MESSAGES.SOURCE_GET });
  if (!sourceTab) return null;
  const website = new URL(sourceTab.url);
  if (!BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(website.protocol)) {
    return null;
  }
  const key = STORAGE.WEBSITE_KEY_PREFIX + website.origin;
  const stored = await browser.storage.local.get(key);
  return stored[key] === undefined ? null : sourceTab.url;
}


// LOOKUPS
/** Iterates over lookup fields across all forms */
function* lookupFields() {
  if (!hasWebsiteConfig()) return;
  for (const form of getForms()) {
    for (const section of form.sections) {
      for (const field of section.fields) {
        if (field.type === FIELD_TYPES.LOOKUP) yield field;
      }
    }
  }
}


/** Checks whether any form requires a lookup folder */
export function needsLookups() {
  return !lookupFields().next().done;
}


/** Collects each active CSV file once before replacing the configuration */
function currentLookups() {
  const files = new Set();
  for (const field of lookupFields()) {
    files.add(getLookupFile(getLookupSettings(field).source));
  }
  return Array.from(files);
}


// CONFIGURATION
/** Loads JSON and reuses compatible CSV files only on the same origin */
export async function loadWebsite(active, file, lookupFiles = null) {
  const previous = lookupFiles === null && hasWebsiteConfig()
    ? new URL(getWebsiteConfig().url).origin
    : null;
  const existing = previous && hasLookupFiles() ? currentLookups() : [];
  const config = await loadWebsiteConfig(file, lookupFiles ?? []);
  if (!active()) {
    clearWebsiteConfig();
    return null;
  }
  const sameSite = previous === new URL(config.url).origin;
  let count = lookupFiles?.length ?? 0;
  let warning = null;
  if (sameSite && existing.length) {
    try {
      count = loadLookupFiles(existing);
    } catch (error) {
      warning = error.message;
    }
  }
  return { sameSite, count, warning };
}


/** Restores encrypted JSON and CSV copies after the user unlocks storage */
export async function restoreWebsite(active, url) {
  const data = await loadWebsiteSettings(url);
  if (!active() || !data) return null;
  return loadWebsite(active, data.configFile, data.lookupFiles);
}


/** Saves or forgets the current website without changing original files */
export function rememberWebsite(enable) {
  const url = getWebsiteConfig().url;
  return enable
    ? saveWebsiteSettings(url, hasLookupFiles())
    : removeWebsiteSettings(url);
}