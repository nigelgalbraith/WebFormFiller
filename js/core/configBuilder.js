// IMPORTS
import "./constants.js";
import { isValidString } from "./helpers.js";

// CONSTANTS
const {
  BROWSER_SETTINGS,
  BUILDER_ACTIONS,
  BUILDER_ERRORS,
  BUILDER_SETTINGS,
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
/** Checks dropdown options for valid and unique values */
function validOptions(options) {
  if (!Array.isArray(options) || !options.length) return false;
  const values = new Set();
  for (const option of options) {
    if (!isValidString(option?.value) || !isValidString(option.label) ||
        values.has(option.value)) return false;
    values.add(option.value);
  }
  return true;
}


/** Creates an editable row from a detected website field */
function createRow(item, ids) {
  const label = item.label.trim();
  const type = item.type;
  const options = structuredClone(item.options || []);
  const needsReview = Boolean(item.needsReview || !type ||
    type === FIELD_TYPES.CHECKBOX ||
    (type === FIELD_TYPES.DROPDOWN && !validOptions(options)));
  const field = {
    id: createId(label, ids),
    label,
    type,
    required: item.required === true,
    visible: BUILDER_SETTINGS.FIELD_DEFAULTS.visible
  };
  if (type === FIELD_TYPES.DROPDOWN) {
    field.options = structuredClone(options);
  }
  if (type === FIELD_TYPES.CHECKBOX) {
    field.default = BUILDER_SETTINGS.FIELD_DEFAULTS.checked;
  }
  return {
    included: !needsReview,
    needsReview,
    websiteId: item.websiteId || "",
    websiteType: item.websiteType,
    formId: item.formId || "",
    formIndex: item.formIndex ?? -1,
    formName: item.formName || "",
    standalone: item.standalone ?? (item.formIndex == null || item.formIndex < 0),
    tabId: item.tabId || "",
    tabName: item.tabName || "",
    tabPath: structuredClone(item.tabPath || []),
    options,
    field,
    targets: [item.selector],
    group: item.group?.trim() || ""
  };
}


/** Creates separate or combined Form Filler drafts */
export function createFormDrafts(detected, combine = false) {
  const groups = new Map();
  const formIds = new Set();
  for (const item of detected) {
    const key = combine ? "combined" :
      JSON.stringify([item.formId || "", item.formIndex ?? -1]);
    if (!groups.has(key)) {
      const name = (combine ? "" : item.formName?.trim()) ||
        FORM_LABELS.FORM + " " + (groups.size + 1);
      const form = {
        id: createId(name, formIds),
        name,
        rows: []
      };
      groups.set(key, { form, ids: new Set() });
    }
    const { form, ids } = groups.get(key);
    form.rows.push(createRow(item, ids));
  }
  return Array.from(groups.values(), entry => entry.form);
}


// FIELD COMPATIBILITY
/** Field types that can share text-based values */
const textTypes = new Set([
  FIELD_TYPES.TEXT,
  FIELD_TYPES.EMAIL,
  FIELD_TYPES.TEL,
  FIELD_TYPES.URL,
  FIELD_TYPES.TEXTAREA
]);


/** Field types that require an identical source type */
const matchingTypes = new Set([
  FIELD_TYPES.NUMBER,
  FIELD_TYPES.DATE,
  FIELD_TYPES.TIME,
  FIELD_TYPES.CHECKBOX,
  FIELD_TYPES.DROPDOWN
]);


/** Checks type compatibility for the field picker and sharing logic */
export function canShareFieldTypes(destinationType, sourceType) {
  if (textTypes.has(destinationType)) return textTypes.has(sourceType);
  return matchingTypes.has(destinationType) && destinationType === sourceType;
}


// SHARED FIELDS
/** Links a website destination to the selected Form Filler field */
export function shareField(form, row, source) {
  if (row === source) return;
  if (!form.rows.includes(row) || !form.rows.includes(source) ||
      !canShareFieldTypes(row.field.type, source.field.type)) {
    throw new Error(BUILDER_ERRORS.INCOMPATIBLE_FIELD(row.field.label));
  }
  const field = source.field;
  const value = row.field.default;
  if (value !== undefined && field.default !== undefined && value !== field.default) {
    throw new Error(BUILDER_ERRORS.CONFLICTING_DEFAULTS(field.label));
  }
  checkOptions(row, field);
  const previous = row.field;
  if (!form.rows.some(item => item !== row && item.field === previous)) {
    for (const { field: lookup } of form.rows) {
      if (lookup.type === FIELD_TYPES.LOOKUP &&
          Object.values(lookup.populate || {}).includes(previous.id)) {
        throw new Error(BUILDER_ERRORS.EXCLUDED_FIELD(previous.id, lookup.label));
      }
    }
  }
  if (field.default === undefined && value !== undefined) {
    field.default = value;
  }
  field.required ||= row.field.required;
  row.field = field;
}


/** Separates a shared destination into an independent Form Filler field */
export function separateField(form, row) {
  if (!form.rows.some(other => other !== row && other.field === row.field)) return;
  const ids = new Set(form.rows.map(item => item.field.id));
  row.field = structuredClone(row.field);
  row.field.id = createId(row.field.label, ids);
}


/** Checks dropdown compatibility against detected website options */
function checkOptions(row, field) {
  if (field.type !== FIELD_TYPES.DROPDOWN) return;
  if (!validOptions(field.options)) {
    throw new Error(BUILDER_ERRORS.INVALID_OPTIONS);
  }
  if (row.options?.length) {
    const allowed = new Set(row.options.map(option => option.value));
    if (field.options.some(option => !allowed.has(option.value))) {
      throw new Error(BUILDER_ERRORS.INVALID_OPTION(field.label));
    }
  }
}


// VALIDATION
/** Checks the destination and preserves the page path, query and fragment */
function validateUrl(url) {
  if (!isValidString(url)) {
    throw new Error(ERROR_MESSAGES.WEBSITE_URL_IS_MISSING);
  }
  let page;
  try {
    page = new URL(url);
  } catch {
    throw new Error(ERROR_MESSAGES.INVALID_WEBSITE_URL);
  }
  if (!BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(page.protocol)) {
    throw new Error(ERROR_MESSAGES.UNSUPPORTED_WEBSITE_PROTOCOL);
  }
  if (page.username || page.password) {
    throw new Error(ERROR_MESSAGES.INVALID_WEBSITE_URL);
  }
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


/** Validates and prepares a field for JSON generation */
function validateField(field) {
  const type = field.type;
  if (!isValidString(field.label)) {
    throw new Error(BUILDER_ERRORS.INVALID_FIELD);
  }
  if (type === FIELD_TYPES.CONSTANT) {
    const value = field.value ?? field.default;
    if (value == null || String(value).trim() === "") {
      throw new Error(BUILDER_ERRORS.MISSING_CONSTANT(field.label));
    }
    field.value = String(value);
    field.required = false;
    delete field.default;
    delete field.options;
    return;
  }
  delete field.value;
  if (type !== FIELD_TYPES.DROPDOWN) delete field.options;
  if (field.default === "") delete field.default;
  if (FIELD_SETTINGS.FORM_INPUT_TYPES.includes(type)) return;
  switch (type) {
    case FIELD_TYPES.TEXTAREA:
    case FIELD_TYPES.CHECKBOX:
      if (type === FIELD_TYPES.CHECKBOX && field.default !== undefined &&
          typeof field.default !== "boolean") {
        throw new Error(ERROR_MESSAGES.INVALID_CHECKBOX_OR_RADIO_BUTTON_VALUE);
      }
      return;
    case FIELD_TYPES.DROPDOWN:
      if (!Array.isArray(field.options) || !field.options.length) {
        throw new Error(ERROR_MESSAGES.MISSING_DROPDOWN_OPTIONS_FOR(field.id));
      }
      if (!validOptions(field.options)) {
        throw new Error(BUILDER_ERRORS.INVALID_OPTIONS);
      }
      if (field.default !== undefined &&
          !field.options.some(option => option.value === field.default)) {
        throw new Error(BUILDER_ERRORS.INVALID_DEFAULT);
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
    if (!isValidString(target)) {
      throw new Error(ERROR_MESSAGES.MISSING_CSS_SELECTOR);
    }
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
/** Creates unique Form Filler fields and their website mappings */
function buildForm(form, rows) {
  const ids = new Set();
  const targets = new Set();
  const fields = new Map();
  const mappings = [];
  for (const row of rows) {
    if (!fields.has(row.field)) {
      const field = structuredClone(row.field);
      checkId(field.id, ids, ERROR_MESSAGES.DUPLICATE_FIELD_ID,
        ERROR_MESSAGES.INVALID_FIELD_DEFINITION_IN(form.id));
      validateField(field);
      fields.set(row.field, field);
    }
    const field = fields.get(row.field);
    checkOptions(row, field);
    const mapping = {
      value: "{" + field.id + "}",
      targets: buildTargets(row, targets)
    };
    if (isValidString(row.group)) mapping.group = row.group.trim();
    mappings.push(mapping);
  }
  for (const field of fields.values()) {
    if (field.type !== FIELD_TYPES.LOOKUP) continue;
    for (const id of Object.values(field.populate || {})) {
      if (!ids.has(id)) {
        throw new Error(BUILDER_ERRORS.EXCLUDED_FIELD(id, field.label));
      }
    }
  }
  return {
    id: form.id,
    name: form.name.trim(),
    sections: [{
      title: form.name.trim(),
      fields: Array.from(fields.values())
    }],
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
    if (!isValidString(form.name)) {
      throw new Error(ERROR_MESSAGES.INVALID_FORM_DEFINITION);
    }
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