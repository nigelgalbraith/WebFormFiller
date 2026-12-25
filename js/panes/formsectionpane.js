// IMPORTS
import { el, renderHostTitle } from "../core/helpers.js";
import { getLookupSettings } from "../core/configmanager.js";
import { attachLookup, closeSuggestions } from "../core/lookupmanager.js";

// CONSTANTS
const PANE_CLASS = "pane pane-host--form-section";
const GRID_CLASS = "form-grid";
const ROW_CLASS = "form-row";
const LABEL_CLASS = "form-label";
const CONTAINER_CLASS = "field-container";
const INPUT_CLASS = "form-input";
const SELECT_CLASS = "form-select";
const TEXTAREA_CLASS = "form-textarea";
const ERROR_CLASS = "field-error";
const DESCRIPTION_CLASS = "field-description";
const LOOKUP_CLASS = "lookup-container";

const INPUT_TYPES = new Set([
  "text",
  "email",
  "tel",
  "number",
  "date",
  "time",
  "url"
]);

// BUILD
/** Creates a label associated with a configured field */
function createLabel(field) {
  const label = el("label", LABEL_CLASS, field.label || field.id);
  label.htmlFor = `field-${field.id}`;
  if (field.required) label.classList.add("required");
  return label;
}


/** Creates a standard input control */
function createInput(field) {
  const input = el("input", INPUT_CLASS);
  input.type = field.type;
  return input;
}


/** Creates a multiline text control */
function createTextArea(field) {
  const textarea = el("textarea", TEXTAREA_CLASS);
  textarea.rows = field.rows || 4;
  return textarea;
}


/** Creates a dropdown using configured labels and values */
function createDropdown(field) {
  const select = el("select", SELECT_CLASS);
  if (!Array.isArray(field.options)) {
    throw new Error(`Missing dropdown options for ${field.id}.`);
  }
  if (field.placeholder || field.default === undefined) {
    const placeholder = el("option", "", field.placeholder || "Select an option");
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
  input.type = "checkbox";
  return input;
}


/** Creates a visible or hidden fixed-value control */
function createConstant(field) {
  const input = el("input", INPUT_CLASS);
  input.type = field.visible === false ? "hidden" : "text";
  input.value = field.value ?? "";
  input.readOnly = true;
  return input;
}


/** Creates a text control for CSV autocomplete */
function createLookup() {
  const input = el("input", INPUT_CLASS);
  input.type = "text";
  input.autocomplete = "off";
  return input;
}


// ATTRIBUTES
/** Applies common configuration attributes to a field */
function applyFieldAttributes(element, field) {
  element.id = `field-${field.id}`;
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
  if (field.type === "checkbox") {
    element.checked = field.default === true;
  } else if (field.type !== "constant" && field.default !== undefined) {
    element.value = field.default;
  }
}


/** Creates the appropriate control for the configured field type */
function createFieldElement(field) {
  let element;
  if (INPUT_TYPES.has(field.type)) {
    element = createInput(field);
  } else {
    switch (field.type) {
      case "textarea":
        element = createTextArea(field);
        break;
      case "dropdown":
        element = createDropdown(field);
        break;
      case "checkbox":
        element = createCheckbox();
        break;
      case "constant":
        element = createConstant(field);
        break;
      case "lookup":
        element = createLookup();
        break;
      default:
        throw new Error(`Unsupported field type: ${field.type}`);
    }
  }
  applyFieldAttributes(element, field);
  return element;
}


// FIELD LAYOUT
/** Creates a complete field row with label, control and validation message */
function buildFieldRow(field) {
  const row = el("div", ROW_CLASS);
  const container = el("div", CONTAINER_CLASS);
  const element = createFieldElement(field);
  const error = el("div", ERROR_CLASS);
  row.id = `row-${field.id}`;
  row.hidden = field.visible === false;
  error.id = `error-${field.id}`;
  error.setAttribute("role", "alert");
  element.setAttribute("aria-describedby", error.id);
  row.appendChild(createLabel(field));
  if (field.type === "lookup") {
    const lookupContainer = el("div", LOOKUP_CLASS);
    lookupContainer.appendChild(element);
    container.appendChild(lookupContainer);
  } else if (field.type === "checkbox") {
    const group = el("div", "checkbox-group");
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
    const description = el("div", DESCRIPTION_CLASS, field.description);
    description.id = `description-${field.id}`;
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


// VALUES
/** Retrieves the current value of a field */
function readFieldValue(field) {
  if (field.config.type === "constant") {
    return field.config.value ?? "";
  }
  if (field.config.type === "checkbox") {
    return field.element.checked;
  }
  return field.element.value.trim();
}


/** Updates a field while protecting configured constants */
function writeFieldValue(field, value) {
  if (field.config.type === "constant") return;
  if (field.config.type === "checkbox") {
    field.element.checked = value === true;
  } else {
    field.element.value = value ?? "";
  }
  field.element.setCustomValidity("");
  clearFieldError(field);
  field.element.dispatchEvent(new Event("change", { bubbles: true }));
}


/** Restores a field to its configured default value */
function resetField(field) {
  const { config, element } = field;
  if (config.type === "constant") {
    element.value = config.value ?? "";
  } else if (config.type === "checkbox") {
    element.checked = config.default === true;
  } else {
    element.value = config.default ?? "";
  }
  element.setCustomValidity("");
  clearFieldError(field);
}


// VALIDATION
/** Displays a validation message beneath a field */
function setFieldError(field, message) {
  field.element.setAttribute("aria-invalid", "true");
  field.error.textContent = message;
}


/** Removes an existing validation message */
function clearFieldError(field) {
  if (field.lookupError) {
    setFieldError(field, field.lookupError);
    return;
  }
  field.element.removeAttribute("aria-invalid");
  field.error.textContent = "";
}


/** Validates an individual field against its configured requirements */
function validateField(field) {
  const { config, element, row } = field;
  clearFieldError(field);
  if (row.hidden || config.disabled || element.readOnly) return true;
  if (field.lookupError) {
    setFieldError(field, field.lookupError);
    return false;
  }
  if (element.disabled) return true;
  const value = readFieldValue(field);
  if (config.required && (value === "" || value === false)) {
    setFieldError(field, `${config.label || config.id} is required.`);
    return false;
  }
  if (!element.checkValidity()) {
    setFieldError(field, element.validationMessage);
    return false;
  }
  return true;
}


// PANE
/** Builds a reusable form section from its JSON configuration */
export async function buildFormSectionPane(settings, api) {
  const { events } = api;
  const host = el("section", PANE_CLASS);
  const grid = el("div", GRID_CLASS);
  const fields = new Map();
  const cleanups = [];
  const lookupCleanups = new Map();
  let lookupVersion = 0;
  let destroyed = false;
  if (settings.title) renderHostTitle(host, settings.title);
  host.appendChild(grid);

  // FIELD ACCESS
  /** Checks whether this pane contains the requested field */
  function hasField(fieldId) {
    return fields.has(fieldId);
  }


  /** Retrieves the value of an individual field */
  function getFieldValue(fieldId) {
    const field = fields.get(fieldId);
    if (!field) throw new Error(`Field not found: ${fieldId}`);
    return readFieldValue(field);
  }


  /** Updates an individual field in this pane */
  function setFieldValue(fieldId, value) {
    const field = fields.get(fieldId);
    if (!field) throw new Error(`Field not found: ${fieldId}`);
    writeFieldValue(field, value);
  }


  /** Returns the current values of all fields in this pane */
  function getValues() {
    const values = Object.create(null);
    for (const [fieldId, field] of fields) {
      values[fieldId] = readFieldValue(field);
    }
    return values;
  }


  // FORM OPERATIONS
  /** Restores this pane to its configured defaults */
  function clearForm() {
    closeSuggestions();
    for (const field of fields.values()) {
      resetField(field);
    }
  }


  /** Validates all fields and optionally focuses the first invalid field */
  function validateForm(focusInvalid = true) {
    let firstInvalid = null;
    for (const field of fields.values()) {
      if (!validateField(field) && !firstInvalid) {
        firstInvalid = field.element;
      }
    }
    if (firstInvalid && focusInvalid) firstInvalid.focus();
    return firstInvalid === null;
  }


  // EVENTS
  /** Registers field input and change handlers */
  function registerFieldEvents(field) {
    const onInput = function () {
      clearFieldError(field);
    };
    const onChange = function () {
      events.emit("field:changed", {
        fieldId: field.config.id,
        value: readFieldValue(field)
      });
    };
    field.element.addEventListener("input", onInput);
    field.element.addEventListener("change", onChange);
    cleanups.push(function () {
      field.element.removeEventListener("input", onInput);
      field.element.removeEventListener("change", onChange);
    });
  }


  // LOOKUPS
  /** Populates lookup destinations within this pane or another pane */
  function populateLookupField(fieldId, value) {
    if (hasField(fieldId)) {
      setFieldValue(fieldId, value);
      return;
    }
    if (typeof api.setFieldValue !== "function") {
      throw new Error(`Lookup destination not found: ${fieldId}`);
    }
    api.setFieldValue(fieldId, value);
  }


  /** Removes existing autocomplete handlers */
  function clearLookups() {
    closeSuggestions();
    for (const cleanup of lookupCleanups.values()) {
      cleanup();
    }
    lookupCleanups.clear();
  }


  /** Attaches local CSV autocomplete to configured lookup fields */
  async function initialiseLookups() {
    if (destroyed) return;
    const version = ++lookupVersion;
    clearLookups();
    for (const field of fields.values()) {
      if (field.config.type !== "lookup") continue;
      field.lookupError = "Loading lookup data...";
      field.element.readOnly = true;
      setFieldError(field, field.lookupError);
    }
    for (const field of fields.values()) {
      if (destroyed || version !== lookupVersion) return;
      if (field.config.type !== "lookup") continue;
      try {
        const lookupSettings = getLookupSettings(field.config);
        const cleanup = await attachLookup(
          field.element,
          lookupSettings,
          populateLookupField
        );
        if (destroyed || version !== lookupVersion) {
          cleanup();
          return;
        }
        lookupCleanups.set(field.config.id, cleanup);
        field.lookupError = null;
        field.element.readOnly = Boolean(field.config.readonly);
        field.element.setCustomValidity("");
        clearFieldError(field);
      } catch (error) {
        if (destroyed || version !== lookupVersion) return;
        field.lookupError = error.message;
        field.element.readOnly = Boolean(field.config.readonly);
        field.element.setCustomValidity("");
        setFieldError(field, field.lookupError);
      }
    }
  }


  /** Reloads autocomplete when the local lookup folder changes */
  function onLookupChange() {
    return initialiseLookups();
  }


  // CLEANUP
  /** Removes field listeners, autocomplete handlers and field references */
  function destroy() {
    destroyed = true;
    lookupVersion++;
    clearLookups();
    for (let index = cleanups.length - 1; index >= 0; index--) {
      cleanups[index]();
    }
    cleanups.length = 0;
    fields.clear();
  }


  // INITIALISE
  /** Creates configured fields and initialises their lookup controls */
  try {
    for (const config of settings.fields) {
      const field = buildFieldRow(config);
      fields.set(config.id, field);
      registerFieldEvents(field);
      grid.appendChild(field.row);
    }
    host.hidden = settings.fields.every((field) => field.visible === false);
    const offLookup = events.on("lookup:changed", onLookupChange);
    cleanups.push(offLookup);
    await initialiseLookups();
  } catch (error) {
    destroy();
    throw error;
  }

  return {
    node: host,
    hasField,
    getFieldValue,
    setFieldValue,
    getValues,
    clearForm,
    validateForm,
    destroy
  };
}