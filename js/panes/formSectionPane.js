// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";
import { buildFieldRow } from "../core/fieldBuilder.js";
import { getLookupSettings } from "../core/configManager.js";
import { attachLookup, closeSuggestions } from "../core/lookupManager.js";

// CONSTANTS
const {
  CSS_CLASSES,
  ERROR_MESSAGES,
  EVENTS,
  FIELD_TYPES,
  STATUS_MESSAGES,
  VALIDATION_MESSAGES
} = globalThis.WebFormFillerConstants;


// VALUES
/** Retrieves the current value of a field */
function readFieldValue(field) {
  if (field.config.type === FIELD_TYPES.CONSTANT) {
    return field.config.value ?? "";
  }
  if (field.config.type === FIELD_TYPES.CHECKBOX) {
    return field.element.checked;
  }
  return field.element.value.trim();
}


/** Updates a field while protecting configured constants */
function writeFieldValue(field, value) {
  if (field.config.type === FIELD_TYPES.CONSTANT) return;
  if (field.config.type === FIELD_TYPES.CHECKBOX) {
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
  if (config.type === FIELD_TYPES.CONSTANT) {
    element.value = config.value ?? "";
  } else if (config.type === FIELD_TYPES.CHECKBOX) {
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
    setFieldError(field, VALIDATION_MESSAGES.FIELD_REQUIRED(config.label || config.id));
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
  const host = el("section", CSS_CLASSES.FORM_SECTION_PANE);
  const grid = el("div", CSS_CLASSES.FORM_GRID);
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
    if (!field) throw new Error(ERROR_MESSAGES.FIELD_NOT_FOUND(fieldId));
    return readFieldValue(field);
  }


  /** Updates an individual field in this pane */
  function setFieldValue(fieldId, value) {
    const field = fields.get(fieldId);
    if (!field) throw new Error(ERROR_MESSAGES.FIELD_NOT_FOUND(fieldId));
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
      events.emit(EVENTS.FIELD_CHANGED, {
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
      throw new Error(ERROR_MESSAGES.LOOKUP_DESTINATION_NOT_FOUND(fieldId));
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
      if (field.config.type !== FIELD_TYPES.LOOKUP) continue;
      field.lookupError = STATUS_MESSAGES.LOOKUP_LOADING;
      field.element.readOnly = true;
      setFieldError(field, field.lookupError);
    }
    for (const field of fields.values()) {
      if (destroyed || version !== lookupVersion) return;
      if (field.config.type !== FIELD_TYPES.LOOKUP) continue;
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
    const offLookup = events.on(EVENTS.LOOKUP_CHANGED, onLookupChange);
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