// IMPORTS
import "./constants.js";
import { el } from "./helpers.js";

// CONSTANTS
const {
  CSS_CLASSES,
  DOM_IDS,
  ERROR_MESSAGES,
  FIELD_SETTINGS,
  FIELD_TYPES,
  FORM_LABELS
} = globalThis.WebFormFillerConstants;


// BUILD
/** Creates a label associated with a configured field */
function createLabel(field) {
  const label = el("label", CSS_CLASSES.FORM_LABEL, field.label || field.id);
  label.htmlFor = DOM_IDS.FIELD_ID_PREFIX + field.id;
  if (field.required) label.classList.add(CSS_CLASSES.REQUIRED_FIELD);
  return label;
}


/** Creates a standard input control */
function createInput(field) {
  const input = el("input", CSS_CLASSES.FORM_INPUT);
  input.type = field.type;
  return input;
}


/** Creates a multiline text control */
function createTextArea(field) {
  const textarea = el("textarea", CSS_CLASSES.FORM_TEXTAREA);
  textarea.rows = field.rows || FIELD_SETTINGS.DEFAULT_TEXTAREA_ROWS;
  return textarea;
}


/** Creates a dropdown using configured labels and values */
function createDropdown(field) {
  const select = el("select", CSS_CLASSES.FORM_SELECT);
  if (!Array.isArray(field.options)) {
    throw new Error(ERROR_MESSAGES.MISSING_DROPDOWN_OPTIONS_FOR(field.id));
  }
  if (field.placeholder || field.default === undefined) {
    const placeholder = el("option", "", field.placeholder || FORM_LABELS.DEFAULT_OPTION);
    placeholder.value = "";
    select.appendChild(placeholder);
  }
  for (const item of field.options) {
    const option = el("option");
    if (typeof item === "object" && item !== null) {
      option.value = item.value;
      option.textContent = item.label;
    } else {
      option.value = item;
      option.textContent = item;
    }
    select.appendChild(option);
  }
  return select;
}


/** Creates a checkbox control */
function createCheckbox() {
  const input = el("input");
  input.type = FIELD_TYPES.CHECKBOX;
  return input;
}


/** Creates a visible or hidden fixed-value control */
function createConstant(field) {
  const input = el("input", CSS_CLASSES.FORM_INPUT);
  input.type = field.visible === false ? FIELD_TYPES.HIDDEN : FIELD_TYPES.TEXT;
  input.value = field.value ?? "";
  input.readOnly = true;
  return input;
}


/** Creates a text control for CSV autocomplete */
function createLookup() {
  const input = el("input", CSS_CLASSES.FORM_INPUT);
  input.type = FIELD_TYPES.TEXT;
  input.autocomplete = "off";
  return input;
}


// ATTRIBUTES
/** Applies common configuration attributes to a field */
function applyFieldAttributes(element, field) {
  element.id = DOM_IDS.FIELD_ID_PREFIX + field.id;
  element.name = field.id;
  element.dataset.fieldId = field.id;
  element.dataset.fieldType = field.type;
  element.autocomplete = "off";
  if (field.placeholder !== undefined) element.placeholder = field.placeholder;
  if (field.required) element.required = true;
  if (field.readonly) element.readOnly = true;
  if (field.disabled) element.disabled = true;
  if (field.min !== undefined) element.min = field.min;
  if (field.max !== undefined) element.max = field.max;
  if (field.step !== undefined) element.step = field.step;
  if (field.min_length !== undefined) element.minLength = field.min_length;
  if (field.max_length !== undefined) element.maxLength = field.max_length;
  if (field.pattern !== undefined) element.pattern = field.pattern;
  if (field.type === FIELD_TYPES.CHECKBOX) {
    element.checked = field.default === true;
  } else if (field.type !== FIELD_TYPES.CONSTANT && field.default !== undefined) {
    element.value = field.default;
  }
}


/** Creates the appropriate control for the configured field type */
function createFieldElement(field) {
  let element;
  if (FIELD_SETTINGS.FORM_INPUT_TYPES.includes(field.type)) {
    element = createInput(field);
  } else {
    switch (field.type) {
      case FIELD_TYPES.TEXTAREA:
        element = createTextArea(field);
        break;
      case FIELD_TYPES.DROPDOWN:
        element = createDropdown(field);
        break;
      case FIELD_TYPES.CHECKBOX:
        element = createCheckbox();
        break;
      case FIELD_TYPES.CONSTANT:
        element = createConstant(field);
        break;
      case FIELD_TYPES.LOOKUP:
        element = createLookup();
        break;
      default:
        throw new Error(ERROR_MESSAGES.UNSUPPORTED_FIELD_TYPE(field.type));
    }
  }
  applyFieldAttributes(element, field);
  return element;
}


// FIELD LAYOUT
/** Creates a complete field row with label, control and validation message */
export function buildFieldRow(field) {
  const row = el("div", CSS_CLASSES.FORM_ROW);
  const container = el("div", CSS_CLASSES.FIELD_CONTAINER);
  const element = createFieldElement(field);
  const error = el("div", CSS_CLASSES.FIELD_ERROR);
  row.id = DOM_IDS.FIELD_ROW_ID_PREFIX + field.id;
  row.hidden = field.visible === false;
  error.id = DOM_IDS.FIELD_ERROR_ID_PREFIX + field.id;
  error.setAttribute("role", "alert");
  element.setAttribute("aria-describedby", error.id);
  row.appendChild(createLabel(field));
  if (field.type === FIELD_TYPES.LOOKUP) {
    const lookupContainer = el("div", CSS_CLASSES.LOOKUP_CONTAINER);
    lookupContainer.appendChild(element);
    container.appendChild(lookupContainer);
  } else if (field.type === FIELD_TYPES.CHECKBOX) {
    const group = el("div", CSS_CLASSES.CHECKBOX_GROUP);
    group.appendChild(element);
    if (field.caption) {
      const caption = el("label", "", field.caption);
      caption.htmlFor = element.id;
      group.appendChild(caption);
    }
    container.appendChild(group);
  } else {
    container.appendChild(element);
  }
  if (field.description) {
    const description = el("div", CSS_CLASSES.FIELD_DESCRIPTION, field.description);
    description.id = DOM_IDS.FIELD_DESCRIPTION_ID_PREFIX + field.id;
    container.appendChild(description);
    element.setAttribute("aria-describedby", `${description.id} ${error.id}`);
  }
  container.appendChild(error);
  row.appendChild(container);
  return {
    config: field,
    row,
    element,
    error,
    lookupError: null
  };
}