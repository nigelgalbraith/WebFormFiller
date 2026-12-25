// IMPORTS
import { fetchJSON, isValidString } from "./helpers.js";

// STATE
const APPLICATION_CONFIG_PATH = "config/ApplicationConfig.json";
const websiteConfigs = new Map();
let applicationConfig = null;

// VALIDATION
/** Validates the main application configuration */
function validateApplicationConfig(config) {
  if (!isValidString(config?.application?.title)) {
    throw new Error("Application title is missing.");
  }
  if (!config.appearance) {
    throw new Error("Appearance configuration is missing.");
  }
  if (!config.lookup) {
    throw new Error("Lookup configuration is missing.");
  }
  if (!config.workflow) {
    throw new Error("Workflow configuration is missing.");
  }
  if (!Array.isArray(config.websites) || config.websites.length === 0) {
    throw new Error("No websites have been configured.");
  }
  const websiteIds = new Set();
  for (const website of config.websites) {
    if (!isValidString(website.id)) {
      throw new Error("Website ID is missing.");
    }
    if (!isValidString(website.name)) {
      throw new Error(`Website name is missing for ${website.id}.`);
    }
    if (!isValidString(website.config)) {
      throw new Error(`Configuration path is missing for ${website.id}.`);
    }
    if (typeof website.enabled !== "boolean") {
      throw new Error(`Invalid enabled setting for ${website.id}.`);
    }
    if (websiteIds.has(website.id)) {
      throw new Error(`Duplicate website ID: ${website.id}`);
    }
    websiteIds.add(website.id);
  }
}


/** Validates a website URL and its available forms */
function validateWebsiteConfig(config, websiteId) {
  if (!isValidString(config?.url)) {
    throw new Error(`Website URL is missing for ${websiteId}.`);
  }
  let websiteUrl;
  try {
    websiteUrl = new URL(config.url);
  } catch {
    throw new Error(`Invalid website URL for ${websiteId}.`);
  }
  if (!["http:", "https:"].includes(websiteUrl.protocol)) {
    throw new Error(`Unsupported website protocol for ${websiteId}.`);
  }
  if (!Array.isArray(config.forms) || config.forms.length === 0) {
    throw new Error(`No forms configured for ${websiteId}.`);
  }
  const formIds = new Set();
  for (const form of config.forms) {
    if (!isValidString(form.id) || !isValidString(form.name)) {
      throw new Error(`Invalid form definition in ${websiteId}.`);
    }
    if (formIds.has(form.id)) {
      throw new Error(`Duplicate form ID: ${form.id}`);
    }
    formIds.add(form.id);
    validateFormConfig(form);
  }
}


/** Validates form sections, fields, mappings and workflow buttons */
function validateFormConfig(form) {
  if (!Array.isArray(form.sections) || form.sections.length === 0) {
    throw new Error(`No sections configured for ${form.id}.`);
  }
  const fieldIds = new Set();
  for (const section of form.sections) {
    if (!Array.isArray(section.fields)) {
      throw new Error(`Invalid field list in ${form.id}.`);
    }
    for (const field of section.fields) {
      if (!isValidString(field.id) || !isValidString(field.type)) {
        throw new Error(`Invalid field definition in ${form.id}.`);
      }
      if (fieldIds.has(field.id)) {
        throw new Error(`Duplicate field ID: ${field.id}`);
      }
      fieldIds.add(field.id);
    }
  }
  validateMappings(form, fieldIds);
  validateButtons(form);
}


/** Validates destination selectors and field references */
function validateMappings(form, fieldIds) {
  if (!Array.isArray(form.mappings)) {
    throw new Error(`Invalid mappings in ${form.id}.`);
  }
  for (const mapping of form.mappings) {
    if (!isValidString(mapping.value)) {
      throw new Error(`Missing mapping value in ${form.id}.`);
    }
    if (!Array.isArray(mapping.targets) || mapping.targets.length === 0) {
      throw new Error(`Missing mapping targets in ${form.id}.`);
    }
    for (const target of mapping.targets) {
      if (!isValidString(target)) {
        throw new Error(`Invalid target selector in ${form.id}.`);
      }
      try {
        document.querySelector(target);
      } catch {
        throw new Error(`Invalid CSS selector: ${target}`);
      }
    }
    const references = mapping.value.matchAll(/\{([^{}]+)\}/g);
    for (const reference of references) {
      if (!fieldIds.has(reference[1])) {
        throw new Error(`Unknown field reference: ${reference[1]}`);
      }
    }
  }
}


/** Validates workflow buttons and their configured steps */
function validateButtons(form) {
  if (!Array.isArray(form.buttons) || form.buttons.length === 0) {
    throw new Error(`No buttons configured for ${form.id}.`);
  }
  for (const button of form.buttons) {
    if (!isValidString(button.label)) {
      throw new Error(`Missing button label in ${form.id}.`);
    }
    if (!Array.isArray(button.steps) || button.steps.length === 0) {
      throw new Error(`No steps configured for ${button.label}.`);
    }
    for (const step of button.steps) {
      if (!isValidString(step.action)) {
        throw new Error(`Invalid action in ${button.label}.`);
      }
    }
  }
}


// LOAD
/** Loads the application configuration and all enabled websites */
export async function loadConfiguration() {
  const config = await fetchJSON(APPLICATION_CONFIG_PATH);
  validateApplicationConfig(config);
  const loadedWebsites = new Map();
  for (const website of config.websites) {
    if (!website.enabled) continue;
    const websiteConfig = await fetchJSON(website.config);
    validateWebsiteConfig(websiteConfig, website.id);
    loadedWebsites.set(website.id, websiteConfig);
  }
  if (loadedWebsites.size === 0) {
    throw new Error("No enabled websites found.");
  }
  applicationConfig = config;
  websiteConfigs.clear();
  for (const [id, websiteConfig] of loadedWebsites) {
    websiteConfigs.set(id, websiteConfig);
  }
  return applicationConfig;
}


// RETRIEVE
/** Returns the main application configuration */
export function getApplicationConfig() {
  if (!applicationConfig) {
    throw new Error("Configuration has not been initialised.");
  }
  return applicationConfig;
}


/** Returns application appearance settings */
export function getAppearanceSettings() {
  return getApplicationConfig().appearance;
}


/** Returns all enabled website definitions */
export function getWebsites() {
  return getApplicationConfig().websites.filter((website) => website.enabled);
}


/** Returns a loaded website configuration by ID */
export function getWebsiteConfig(websiteId) {
  if (!websiteConfigs.has(websiteId)) {
    throw new Error(`Website configuration not found: ${websiteId}`);
  }
  return websiteConfigs.get(websiteId);
}


/** Returns all available forms for a website */
export function getForms(websiteId) {
  return getWebsiteConfig(websiteId).forms;
}


/** Returns a specific form configuration */
export function getFormConfig(websiteId, formId) {
  const form = getForms(websiteId).find((item) => item.id === formId);
  if (!form) {
    throw new Error(`Form configuration not found: ${formId}`);
  }
  return form;
}


/** Returns lookup defaults with website and field overrides */
export function getLookupSettings(websiteId, field = {}) {
  const websiteConfig = getWebsiteConfig(websiteId);
  return {
    ...getApplicationConfig().lookup,
    ...(websiteConfig.lookup || {}),
    ...field
  };
}


/** Returns workflow defaults with website and form overrides */
export function getWorkflowSettings(websiteId, formId) {
  const websiteConfig = getWebsiteConfig(websiteId);
  const formConfig = getFormConfig(websiteId, formId);
  return {
    ...getApplicationConfig().workflow,
    ...(websiteConfig.workflow || {}),
    ...(formConfig.workflow || {})
  };
}


// WEBSITE MATCHING
/** Identifies a configured website using the target browser tab URL */
export function findWebsiteByUrl(url) {
  let targetUrl;
  try {
    targetUrl = new URL(url);
  } catch {
    return null;
  }
  const targetPath = targetUrl.pathname.replace(/\/+$/, "");
  for (const website of getWebsites()) {
    const config = getWebsiteConfig(website.id);
    const configuredUrl = new URL(config.url);
    const configuredPath = configuredUrl.pathname.replace(/\/+$/, "");
    if (
      targetUrl.origin === configuredUrl.origin &&
      targetPath === configuredPath &&
      (!configuredUrl.hash || targetUrl.hash === configuredUrl.hash)
    ) {
      return website;
    }
  }
  return null;
}