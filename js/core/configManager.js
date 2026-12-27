// IMPORTS
import { isValidString } from "./helpers.js";

// CONSTANTS
const APPLICATION_CONFIG = {
  application: {
    title: "Web Form Filler"
  },
  lookup: {
    minimum_characters: 3,
    maximum_results: 10,
    case_sensitive: false
  },
  workflow: {
    default_timeout: 10000,
    stop_on_error: true,
    overwrite_existing: true,
    skip_empty_values: true
  }
};

// STATE
let websiteConfig = null;
let configurationName = null;
let localFiles = new Map();


// VALIDATION
/** Validates the website URL and its available forms */
function validateWebsiteConfig(config) {
  if (!isValidString(config?.url)) {
    throw new Error("Website URL is missing.");
  }
  let websiteUrl;
  try {
    websiteUrl = new URL(config.url);
  } catch {
    throw new Error("Invalid website URL.");
  }
  if (!["http:", "https:"].includes(websiteUrl.protocol)) {
    throw new Error("Unsupported website protocol.");
  }
  if (!Array.isArray(config.forms) || config.forms.length === 0) {
    throw new Error("No forms configured.");
  }
  const formIds = new Set();
  for (const form of config.forms) {
    if (!isValidString(form.id) || !isValidString(form.name)) {
      throw new Error("Invalid form definition.");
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


// PATH MANAGEMENT
/** Normalises a relative local file path */
function normalisePath(path) {
  if (!isValidString(path)) {
    throw new Error("Local file path is missing.");
  }
  const value = path.replace(/\\/g, "/");
  if (
    value.startsWith("/") ||
    /^[a-z][a-z0-9+.-]*:/i.test(value)
  ) {
    throw new Error(`Absolute paths are not permitted: ${path}`);
  }
  const parts = [];
  for (const part of value.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) {
        throw new Error(`Path outside the selected folder: ${path}`);
      }
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  if (parts.length === 0) {
    throw new Error(`Invalid local file path: ${path}`);
  }
  return parts.join("/");
}


/** Returns a file path relative to the selected folder */
function getRelativeFilePath(file) {
  if (!file.webkitRelativePath) {
    return normalisePath(file.name);
  }
  const parts = file.webkitRelativePath
    .replace(/\\/g, "/")
    .split("/");
  parts.shift();
  return normalisePath(parts.join("/"));
}


// CONFIGURATION
/** Initialises the application configuration */
export async function loadConfiguration() {
  clearWebsiteConfig();
  return APPLICATION_CONFIG;
}


/** Clears the active website configuration and lookup files */
export function clearWebsiteConfig() {
  websiteConfig = null;
  configurationName = null;
  localFiles.clear();
}


/** Loads a manual or restored configuration and its optional CSV files */
export async function loadWebsiteConfig(file, lookupFiles = []) {
  if (!file || typeof file.text !== "function") {
    throw new Error("No configuration file selected.");
  }
  if (!/\.json$/i.test(file.name)) {
    throw new Error("Please select a JSON configuration file.");
  }
  let config;
  try {
    const content = await file.text();
    config = JSON.parse(content.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new Error(`Failed to read configuration: ${error.message}`);
  }
  validateWebsiteConfig(config);
  const files = Array.from(lookupFiles);
  const required = getLookupPaths(config);
  const pending = files.length
    ? collectLookupFiles(files, required)
    : new Map();
  websiteConfig = config;
  localFiles = pending;
  configurationName = file.name;
  return websiteConfig;
}


/** Checks whether a website configuration is loaded */
export function hasWebsiteConfig() {
  return websiteConfig !== null;
}


/** Returns the active configuration filename */
export function getConfigurationName() {
  return configurationName;
}


// RETRIEVE
/** Returns the active website configuration */
export function getWebsiteConfig() {
  if (!websiteConfig) {
    throw new Error("No website configuration loaded.");
  }
  return websiteConfig;
}


/** Returns all available forms in the active configuration */
export function getForms() {
  return getWebsiteConfig().forms;
}


/** Returns a specific form configuration */
export function getFormConfig(formId) {
  const form = getForms().find((item) => item.id === formId);
  if (!form) {
    throw new Error(`Form configuration not found: ${formId}`);
  }
  return form;
}


/** Returns lookup defaults with website and field overrides */
export function getLookupSettings(field = {}) {
  const config = getWebsiteConfig();
  return {
    ...APPLICATION_CONFIG.lookup,
    ...(config.lookup || {}),
    ...field
  };
}


/** Returns workflow defaults with website and form overrides */
export function getWorkflowSettings(formId) {
  const config = getWebsiteConfig();
  const form = getFormConfig(formId);
  const settings = {
    ...APPLICATION_CONFIG.workflow,
    ...(config.workflow || {}),
    ...(form.workflow || {})
  };
  if (!Number.isInteger(settings.default_timeout) || settings.default_timeout <= 0) {
    settings.default_timeout = APPLICATION_CONFIG.workflow.default_timeout;
  }
  return settings;
}


// LOCAL LOOKUPS
/** Collects the unique CSV paths required by all configured forms */
function getLookupPaths(config) {
  const paths = new Set();
  for (const form of config.forms) {
    for (const section of form.sections) {
      for (const field of section.fields) {
        if (field.type !== "lookup") continue;
        const source = field.source ?? config.lookup?.source;
        if (!isValidString(source)) {
          throw new Error(`Missing lookup source for ${field.id}.`);
        }
        const path = normalisePath(source);
        if (!/\.csv$/i.test(path)) {
          throw new Error(`Unsupported lookup file type: ${path}`);
        }
        paths.add(path);
      }
    }
  }
  return paths;
}


/** Checks the complete folder before replacing any working lookup files */
function collectLookupFiles(files, required) {
  const loadedFiles = new Map();
  for (const file of Array.from(files || [])) {
    if (!/\.csv$/i.test(file?.name)) continue;
    const path = getRelativeFilePath(file);
    if (!required.has(path)) continue;
    if (loadedFiles.has(path)) {
      throw new Error(`Duplicate lookup file: ${path}`);
    }
    if (typeof file.text !== "function" || file.size === 0) {
      throw new Error(`Invalid or empty lookup file: ${path}`);
    }
    loadedFiles.set(path, file);
  }
  const missing = [...required].filter(path => !loadedFiles.has(path));
  if (missing.length) {
    throw new Error(`Missing lookup files: ${missing.join(", ")}`);
  }
  return loadedFiles;
}


/** Checks whether lookup files are loaded */
export function hasLookupFiles() {
  return localFiles.size > 0;
}


/** Registers a manually selected lookup folder */
export function loadLookupFiles(files) {
  const required = getLookupPaths(getWebsiteConfig());
  localFiles = collectLookupFiles(files, required);
  return localFiles.size;
}


/** Returns a locally registered CSV lookup file */
export function getLookupFile(path) {
  getWebsiteConfig();
  const resolvedPath = normalisePath(path);
  if (!/\.csv$/i.test(resolvedPath)) {
    throw new Error(`Unsupported lookup file type: ${resolvedPath}`);
  }
  const file = localFiles.get(resolvedPath);
  if (!file) {
    throw new Error(`Lookup file not found: ${resolvedPath}`);
  }
  return file;
}


/** Reads the contents of a local CSV lookup file */
export async function readLookupFile(path) {
  const file = getLookupFile(path);
  try {
    const content = await file.text();
    return content.replace(/^\uFEFF/, "");
  } catch (error) {
    throw new Error(`Failed to read lookup file ${path}: ${error.message}`);
  }
}