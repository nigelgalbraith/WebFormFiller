//==================================================
// WEB FORM FILLER - WEBSITE FIELDS
//==================================================
(() => {
  "use strict";
  if (Object.hasOwn(globalThis, "WebFormFillerWebsiteFields")) return;
  // CONSTANTS
  const {
    ERROR_MESSAGES,
    FIELD_SETTINGS
  } = globalThis.WebFormFillerConstants;


  // VALIDATION
  /** Checks whether an element is visible on the page */
  function isVisible(element) {
    if (!element || !element.isConnected) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.visibility !== "collapse" &&
      style.opacity !== "0" &&
      element.getClientRects().length > 0;
  }


  /** Checks whether an element supports field population */
  function isSupportedField(element) {
    if (element instanceof HTMLInputElement) {
      return FIELD_SETTINGS.CONTENT_INPUT_TYPES.includes(element.type);
    }
    if (element instanceof HTMLTextAreaElement) return true;
    if (element instanceof HTMLSelectElement) return !element.multiple;
    return false;
  }


  /** Checks that a field is available for editing */
  function validateField(element, selector) {
    if (!isSupportedField(element)) {
      throw new Error(ERROR_MESSAGES.UNSUPPORTED_FIELD_TYPE(selector));
    }
    if (!isVisible(element)) {
      throw new Error(ERROR_MESSAGES.FIELD_IS_NOT_VISIBLE(selector));
    }
    if (element.matches(":disabled")) {
      throw new Error(ERROR_MESSAGES.FIELD_IS_DISABLED(selector));
    }
    if (element.readOnly) {
      throw new Error(ERROR_MESSAGES.FIELD_IS_READ_ONLY(selector));
    }
  }


  // ELEMENT SELECTION
  /** Retrieves all elements matching a CSS selector */
  function findElements(selector) {
    if (typeof selector !== "string" || !selector.trim()) {
      throw new Error(ERROR_MESSAGES.MISSING_CSS_SELECTOR);
    }
    try {
      return Array.from(document.querySelectorAll(selector));
    } catch {
      throw new Error(ERROR_MESSAGES.INVALID_CSS_SELECTOR(selector));
    }
  }


  /** Retrieves a single matching HTML element */
  function findElement(selector) {
    const elements = findElements(selector);
    if (!elements.length) {
      throw new Error(ERROR_MESSAGES.ELEMENT_NOT_FOUND(selector));
    }
    if (elements.length > 1) {
      throw new Error(ERROR_MESSAGES.MULTIPLE_ELEMENTS_FOUND(selector));
    }
    return elements[0];
  }


  // FIELD VALUES
  /** Retrieves the current value of a supported field */
  function getFieldValue(element) {
    if (element instanceof HTMLInputElement &&
        FIELD_SETTINGS.CHECKABLE_INPUT_TYPES.includes(element.type)) {
      return element.checked;
    }
    return element.value;
  }


  /** Determines whether a field already contains a value */
  function hasExistingValue(element) {
    const value = getFieldValue(element);
    if (typeof value === "boolean") return value;
    return String(value ?? "").trim() !== "";
  }


  /** Converts a configured value into a boolean */
  function resolveBoolean(value) {
    if (typeof value === "boolean") return value;
    const normalised = String(value).trim().toLowerCase();
    if (FIELD_SETTINGS.TRUE_FIELD_VALUES.includes(normalised)) return true;
    if (FIELD_SETTINGS.FALSE_FIELD_VALUES.includes(normalised)) return false;
    throw new Error(ERROR_MESSAGES.INVALID_CHECKBOX_OR_RADIO_BUTTON_VALUE);
  }


  /** Resolves a dropdown option using its value or displayed text */
  function resolveSelectValue(element, value) {
    const requested = String(value);
    const options = Array.from(element.options);
    const matches = options.filter(function (option) {
      return !option.matches(":disabled") &&
        (option.value === requested || option.text.trim() === requested);
    });
    if (!matches.length) {
      throw new Error(ERROR_MESSAGES.REQUESTED_DROPDOWN_OPTION_WAS_NOT_FOUND);
    }
    if (matches.length > 1) {
      throw new Error(ERROR_MESSAGES.MULTIPLE_DROPDOWN_OPTIONS_MATCH_THE_REQUESTED_VALUE);
    }
    return matches[0].value;
  }


  /** Converts an instruction value to the appropriate control value */
  function resolveFieldValue(element, value) {
    if (element instanceof HTMLSelectElement) {
      return resolveSelectValue(element, value);
    }
    if (element instanceof HTMLInputElement &&
        FIELD_SETTINGS.CHECKABLE_INPUT_TYPES.includes(element.type)) {
      return resolveBoolean(value);
    }
    return String(value ?? "");
  }


  // FIELD POPULATION
  /** Applies a value using the browser's native property setter */
  function setNativeValue(element, property, value) {
    const prototype = Object.getPrototypeOf(element);
    const descriptor = Object.getOwnPropertyDescriptor(prototype, property);
    if (!descriptor || typeof descriptor.set !== "function") {
      throw new Error(ERROR_MESSAGES.UNABLE_TO_UPDATE_FIELD_PROPERTY(property));
    }
    descriptor.set.call(element, value);
  }


  /** Dispatches input events so the website can process changed values */
  function dispatchFieldEvents(element) {
    element.dispatchEvent(new Event("input", {
      bubbles: true,
      composed: true
    }));
    element.dispatchEvent(new Event("change", {
      bubbles: true
    }));
  }


  /** Updates a supported field and commits its value through browser events */
  function setFieldValue(element, value, selector) {
    element.focus({ preventScroll: true });
    try {
      if (element instanceof HTMLInputElement &&
          FIELD_SETTINGS.CHECKABLE_INPUT_TYPES.includes(element.type)) {
        setNativeValue(element, "checked", value);
      } else {
        setNativeValue(element, "value", value);
      }
      dispatchFieldEvents(element);
    } finally {
      element.blur();
    }
    const updatedElement = findElement(selector);
    if (getFieldValue(updatedElement) !== value) {
      throw new Error(ERROR_MESSAGES.WEBSITE_REJECTED_OR_MODIFIED_THE_VALUE(selector));
    }
  }


  /** Checks all destination fields before modifying the website */
  function prepareInstructions(instructions) {
    if (!Array.isArray(instructions) || !instructions.length) {
      throw new Error(ERROR_MESSAGES.NO_POPULATION_INSTRUCTIONS_SUPPLIED);
    }
    const prepared = [];
    const errors = [];
    const processedElements = new Set();
    for (const instruction of instructions) {
      try {
        const selector = instruction.selector;
        const element = findElement(selector);
        validateField(element, selector);
        if (processedElements.has(element)) {
          throw new Error(ERROR_MESSAGES.DUPLICATE_DESTINATION_FIELD(selector));
        }
        processedElements.add(element);
        const value = resolveFieldValue(element, instruction.value);
        const currentValue = getFieldValue(element);
        if (currentValue !== value &&
            instruction.overwrite_existing !== true &&
            hasExistingValue(element)) {
          throw new Error(ERROR_MESSAGES.FIELD_ALREADY_CONTAINS_DATA(selector));
        }
        prepared.push({
          selector,
          element,
          value,
          currentValue,
          unchanged: currentValue === value
        });
      } catch (error) {
        errors.push(error.message);
      }
    }
    if (errors.length) {
      throw new Error(ERROR_MESSAGES.NO_FIELDS_POPULATED(errors.join("\n")));
    }
    return prepared;
  }


  // PUBLISH
  /** Exposes reusable website field functions to injected scripts */
  Object.defineProperty(globalThis, "WebFormFillerWebsiteFields", {
    value: Object.freeze({
      isVisible,
      isSupportedField,
      validateField,
      findElements,
      findElement,
      getFieldValue,
      resolveSelectValue,
      setNativeValue,
      dispatchFieldEvents,
      setFieldValue,
      prepareInstructions
    })
  });
})();