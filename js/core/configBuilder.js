// IMPORTS
import "./constants.js";
import { isValidString } from "./helpers.js";

// CONSTANTS
const {
  BROWSER_SETTINGS,
  BUILDER_ACTIONS,
  CSS_CLASSES,
  DIALOG_SETTINGS,
  ERROR_MESSAGES,
  FIELD_SETTINGS,
  FIELD_TYPES,
  FORM_LABELS,
  WORKFLOW_ACTIONS
} = globalThis.WebFormFillerConstants;


// IDENTIFIERS
/** Generates a unique ID without changing the displayed label */
function createId(label, used) {
  const base = label.trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "field";
  let id = base;
  let suffix = 2;
  while (used.has(id)) id = base + "_" + suffix++;
  used.add(id);
  return id;
}


// DRAFTS
/** Groups detected controls by their website form */
export function createFormDrafts(detected) {
  const groups = new Map();
  const formIds = new Set();
  for (const item of detected) {
    const index = item.formIndex ?? -1;
    if (!groups.has(index)) {
      const name = item.formName?.trim() || FORM_LABELS.FORM + " " + (groups.size + 1);
      const form = { id: createId(name, formIds), name, rows: [] };
      groups.set(index, { form, ids: new Set() });
    }
    const { form, ids } = groups.get(index);
    const label = item.label.trim();
    const needsReview = Boolean(item.needsReview || !item.type ||
      item.type === FIELD_TYPES.DROPDOWN || item.type === FIELD_TYPES.CHECKBOX);
    form.rows.push({
      included: !needsReview,
      needsReview,
      websiteType: item.websiteType,
      field: {
        id: createId(label, ids),
        label,
        type: item.type,
        required: item.required === true
      },
      targets: [item.selector],
      group: item.group?.trim() || ""
    });
  }
  return Array.from(groups.values(), entry => entry.form);
}


// VALIDATION
/** Checks the destination and preserves the page path, query and fragment */
function validateUrl(url) {
  if (!isValidString(url)) throw new Error(ERROR_MESSAGES.WEBSITE_URL_IS_MISSING);
  let page;
  try {
    page = new URL(url);
  } catch {
    throw new Error(ERROR_MESSAGES.INVALID_WEBSITE_URL);
  }
  if (!BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(page.protocol)) {
    throw new Error(ERROR_MESSAGES.UNSUPPORTED_WEBSITE_PROTOCOL);
  }
  if (page.username || page.password) throw new Error(ERROR_MESSAGES.INVALID_WEBSITE_URL);
  return page.href;
}


/** Checks editable IDs before using them in mapping placeholders */
function checkId(id, used, duplicate, invalid) {
  if (!isValidString(id) || id !== id.trim() || /[{}]/.test(id)) {
    throw new Error(invalid);
  }
  if (used.has(id)) throw new Error(duplicate(id));
  used.add(id);
}


/** Checks that a selected control can be rendered by the form filler */
function validateField(field) {
  const type = field.type;
  if (FIELD_SETTINGS.FORM_INPUT_TYPES.includes(type)) return;
  switch (type) {
    case FIELD_TYPES.TEXTAREA:
    case FIELD_TYPES.CHECKBOX:
    case FIELD_TYPES.CONSTANT:
      return;
    case FIELD_TYPES.DROPDOWN:
      if (!Array.isArray(field.options) || !field.options.length) {
        throw new Error(ERROR_MESSAGES.MISSING_DROPDOWN_OPTIONS_FOR(field.id));
      }
      return;
    case FIELD_TYPES.LOOKUP:
      if (!isValidString(field.source)) {
        throw new Error(ERROR_MESSAGES.MISSING_LOOKUP_SOURCE_FOR(field.id));
      }
      return;
    default:
      throw new Error(ERROR_MESSAGES.UNSUPPORTED_FIELD_TYPE(type));
  }
}


/** Validates selector syntax and rejects duplicate destinations */
function buildTargets(row, used) {
  if (!Array.isArray(row.targets) || !row.targets.length) {
    throw new Error(ERROR_MESSAGES.MISSING_TARGETS_FOR_MAPPING(row.field.id));
  }
  return row.targets.map(target => {
    if (!isValidString(target)) throw new Error(ERROR_MESSAGES.MISSING_CSS_SELECTOR);
    const selector = target.trim();
    try {
      document.querySelector(selector);
    } catch {
      throw new Error(ERROR_MESSAGES.INVALID_CSS_SELECTOR(selector));
    }
    if (used.has(selector)) {
      throw new Error(ERROR_MESSAGES.CONFLICTING_MAPPINGS_FOR_SELECTOR(selector));
    }
    used.add(selector);
    return selector;
  });
}


// WORKFLOWS
/** Creates the default buttons without submitting the website form */
function buildButtons() {
  return [
    {
      label: BUILDER_ACTIONS.CLEAR,
      style: CSS_CLASSES.SECONDARY_BUTTON,
      steps: [
        { action: WORKFLOW_ACTIONS.CLEAR }
      ]
    },
    {
      label: BUILDER_ACTIONS.FILL,
      steps: [
        { action: WORKFLOW_ACTIONS.VALIDATE },
        { action: WORKFLOW_ACTIONS.POPULATE },
        { action: WORKFLOW_ACTIONS.FOCUS_TAB }
      ]
    }
  ];
}


// CONFIGURATION
/** Converts selected rows into a form with matching field references */
function buildForm(form, rows) {
  const ids = new Set();
  const targets = new Set();
  const fields = [];
  const mappings = [];
  for (const row of rows) {
    const field = structuredClone(row.field);
    checkId(field.id, ids, ERROR_MESSAGES.DUPLICATE_FIELD_ID,
      ERROR_MESSAGES.INVALID_FIELD_DEFINITION_IN(form.id));
    validateField(field);
    const mapping = {
      value: "{" + field.id + "}",
      targets: buildTargets(row, targets)
    };
    if (isValidString(row.group)) mapping.group = row.group.trim();
    fields.push(field);
    mappings.push(mapping);
  }
  return {
    id: form.id,
    name: form.name.trim(),
    sections: [{ title: form.name.trim(), fields }],
    mappings,
    buttons: buildButtons()
  };
}


/** Builds a new configuration without changing the active form or storage */
export function buildConfig(url, drafts) {
  const config = { url: validateUrl(url), forms: [] };
  const ids = new Set();
  for (const form of drafts) {
    const rows = form.rows.filter(row => row.included === true);
    if (!rows.length) continue;
    if (!isValidString(form.name)) throw new Error(ERROR_MESSAGES.INVALID_FORM_DEFINITION);
    checkId(form.id, ids, ERROR_MESSAGES.DUPLICATE_FORM_ID,
      ERROR_MESSAGES.INVALID_FORM_DEFINITION);
    config.forms.push(buildForm(form, rows));
  }
  if (!config.forms.length) {
    throw new Error(ERROR_MESSAGES.NO_FIELDS_AVAILABLE_TO_POPULATE);
  }
  return config;
}


/** Formats configuration JSON for preview or export */
export function formatConfig(config) {
  return JSON.stringify(config, null, DIALOG_SETTINGS.JSON_INDENT);
}