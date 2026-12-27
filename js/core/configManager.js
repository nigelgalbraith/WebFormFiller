// IMPORTS
import "./constants.js";
import { isValidString } from "./helpers.js";

// CONSTANTS
const {
  BROWSER_SETTINGS,
  CONFIG_DEFAULTS,
  ERROR_MESSAGES,
  FIELD_TYPES,
  PARSING
} = globalThis.WebFormFillerConstants;

// STATE
let websiteConfig = null;
let configurationName = null;
let localFiles = new Map();


// VALIDATION
/** Validates the website URL and its available forms */
function validateWebsiteConfig(config) {
  if (!isValidString(config?.url)) {
    throw new Error(ERROR_MESSAGES.WEBSITE_URL_IS_MISSING);
  }
  let websiteUrl;
  try {
    websiteUrl = new URL(config.url);
  } catch {
    throw new Error(ERROR_MESSAGES.INVALID_WEBSITE_URL);
  }
  if (!BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(websiteUrl.protocol)) {
    throw new Error(ERROR_MESSAGES.UNSUPPORTED_WEBSITE_PROTOCOL);
  }
  if (!Array.isArray(config.forms) || config.forms.length === 0) {
    throw new Error(ERROR_MESSAGES.NO_FORMS_CONFIGURED);
  }
  const formIds = new Set();
  for (const form of config.forms) {
    if (!isValidString(form.id) || !isValidString(form.name)) {
      throw new Error(ERROR_MESSAGES.INVALID_FORM_DEFINITION);
    }
    if (formIds.has(form.id)) {
      throw new Error(ERROR_MESSAGES.DUPLICATE_FORM_ID(form.id));
    }
    formIds.add(form.id);
    validateFormConfig(form);
  }
}


/** Validates form sections, fields, mappings and workflow buttons */
function validateFormConfig(form) {
  if (!Array.isArray(form.sections) || form.sections.length === 0) {
    throw new Error(ERROR_MESSAGES.NO_SECTIONS_CONFIGURED_FOR(form.id));
  }
  const fieldIds = new Set();
  for (const section of form.sections) {
    if (!Array.isArray(section.fields)) {
      throw new Error(ERROR_MESSAGES.INVALID_FIELD_LIST_IN(form.id));
    }
    for (const field of section.fields) {
      if (!isValidString(field.id) || !isValidString(field.type)) {
        throw new Error(ERROR_MESSAGES.INVALID_FIELD_DEFINITION_IN(form.id));
      }
      if (fieldIds.has(field.id)) {
        throw new Error(ERROR_MESSAGES.DUPLICATE_FIELD_ID(field.id));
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
    throw new Error(ERROR_MESSAGES.INVALID_MAPPINGS_IN(form.id));
  }
  for (const mapping of form.mappings) {
    if (!isValidString(mapping.value)) {
      throw new Error(ERROR_MESSAGES.MISSING_MAPPING_VALUE_IN(form.id));
    }
    if (!Array.isArray(mapping.targets) || mapping.targets.length === 0) {
      throw new Error(ERROR_MESSAGES.MISSING_MAPPING_TARGETS_IN(form.id));
    }
    for (const target of mapping.targets) {
      if (!isValidString(target)) {
        throw new Error(ERROR_MESSAGES.INVALID_TARGET_SELECTOR_IN(form.id));
      }
      try {
        document.querySelector(target);
      } catch {
        throw new Error(ERROR_MESSAGES.INVALID_CSS_SELECTOR(target));
      }
    }
    const references = mapping.value.matchAll(PARSING.PLACEHOLDER);
    for (const reference of references) {
      if (!fieldIds.has(reference[1])) {
        throw new Error(ERROR_MESSAGES.UNKNOWN_FIELD_REFERENCE(reference[1]));
      }
    }
  }
}


/** Validates workflow buttons and their configured steps */
function validateButtons(form) {
  if (!Array.isArray(form.buttons) || form.buttons.length === 0) {
    throw new Error(ERROR_MESSAGES.NO_BUTTONS_CONFIGURED_FOR(form.id));
  }
  for (const button of form.buttons) {
    if (!isValidString(button.label)) {
      throw new Error(ERROR_MESSAGES.MISSING_BUTTON_LABEL_IN(form.id));
    }
    if (!Array.isArray(button.steps) || button.steps.length === 0) {
      throw new Error(ERROR_MESSAGES.NO_STEPS_CONFIGURED_FOR(button.label));
    }
    for (const step of button.steps) {
      if (!isValidString(step.action)) {
        throw new Error(ERROR_MESSAGES.INVALID_ACTION_IN(button.label));
      }
    }
  }
}


// PATH MANAGEMENT
/** Normalises a relative local file path */
function normalisePath(path) {
  if (!isValidString(path)) {
    throw new Error(ERROR_MESSAGES.LOCAL_FILE_PATH_IS_MISSING);
  }
  const value = path.replace(/\\/g, "/");
  if (
    value.startsWith("/") ||
    /^[a-z][a-z0-9+.-]*:/i.test(value)
  ) {
    throw new Error(ERROR_MESSAGES.ABSOLUTE_PATHS_ARE_NOT_PERMITTED(path));
  }
  const parts = [];
  for (const part of value.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) {
        throw new Error(ERROR_MESSAGES.PATH_OUTSIDE_THE_SELECTED_FOLDER(path));
      }
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  if (parts.length === 0) {
    throw new Error(ERROR_MESSAGES.INVALID_LOCAL_FILE_PATH(path));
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
  return CONFIG_DEFAULTS;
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
    throw new Error(ERROR_MESSAGES.NO_CONFIGURATION_FILE_SELECTED);
  }
  if (!PARSING.JSON_FILE.test(file.name)) {
    throw new Error(ERROR_MESSAGES.PLEASE_SELECT_A_JSON_CONFIGURATION_FILE);
  }
  let config;
  try {
    const content = await file.text();
    config = JSON.parse(content.replace(PARSING.BYTE_ORDER_MARK, ""));
  } catch (error) {
    throw new Error(ERROR_MESSAGES.FAILED_TO_READ_CONFIGURATION(error.message));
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
    throw new Error(ERROR_MESSAGES.NO_WEBSITE_CONFIGURATION_LOADED);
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
    throw new Error(ERROR_MESSAGES.FORM_CONFIGURATION_NOT_FOUND(formId));
  }
  return form;
}


/** Returns lookup defaults with website and field overrides */
export function getLookupSettings(field = {}) {
  const config = getWebsiteConfig();
  return {
    ...CONFIG_DEFAULTS.lookup,
    ...(config.lookup || {}),
    ...field
  };
}


/** Returns workflow defaults with website and form overrides */
export function getWorkflowSettings(formId) {
  const config = getWebsiteConfig();
  const form = getFormConfig(formId);
  const settings = {
    ...CONFIG_DEFAULTS.workflow,
    ...(config.workflow || {}),
    ...(form.workflow || {})
  };
  if (!Number.isInteger(settings.default_timeout) || settings.default_timeout <= 0) {
    settings.default_timeout = CONFIG_DEFAULTS.workflow.default_timeout;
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
        if (field.type !== FIELD_TYPES.LOOKUP) continue;
        const source = field.source ?? config.lookup?.source;
        if (!isValidString(source)) {
          throw new Error(ERROR_MESSAGES.MISSING_LOOKUP_SOURCE_FOR(field.id));
        }
        const path = normalisePath(source);
        if (!PARSING.CSV_FILE.test(path)) {
          throw new Error(ERROR_MESSAGES.UNSUPPORTED_LOOKUP_FILE_TYPE(path));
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
    if (!PARSING.CSV_FILE.test(file?.name)) continue;
    const path = getRelativeFilePath(file);
    if (!required.has(path)) continue;
    if (loadedFiles.has(path)) {
      throw new Error(ERROR_MESSAGES.DUPLICATE_LOOKUP_FILE(path));
    }
    if (typeof file.text !== "function" || file.size === 0) {
      throw new Error(ERROR_MESSAGES.INVALID_OR_EMPTY_LOOKUP_FILE(path));
    }
    loadedFiles.set(path, file);
  }
  const missing = [...required].filter(path => !loadedFiles.has(path));
  if (missing.length) {
    throw new Error(ERROR_MESSAGES.MISSING_LOOKUP_FILES(missing.join(", ")));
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
  if (!PARSING.CSV_FILE.test(resolvedPath)) {
    throw new Error(ERROR_MESSAGES.UNSUPPORTED_LOOKUP_FILE_TYPE(resolvedPath));
  }
  const file = localFiles.get(resolvedPath);
  if (!file) {
    throw new Error(ERROR_MESSAGES.LOOKUP_FILE_NOT_FOUND(resolvedPath));
  }
  return file;
}


/** Reads the contents of a local CSV lookup file */
export async function readLookupFile(path) {
  const file = getLookupFile(path);
  try {
    const content = await file.text();
    return content.replace(PARSING.BYTE_ORDER_MARK, "");
  } catch (error) {
    throw new Error(ERROR_MESSAGES.FAILED_TO_READ_LOOKUP_FILE(path, error.message));
  }
}
