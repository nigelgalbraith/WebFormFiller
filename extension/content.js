//==================================================
// WEB FORM FILLER - CONTENT SCRIPT
//==================================================

(() => {
  "use strict";

  // STATE
  const EXTENSION = globalThis.browser || globalThis.chrome;
  const SCRIPT_KEY = "__webFormFillerContentLoaded";
  const DEFAULT_TIMEOUT = 10000;
  const POPULATION_SETTLE_TIME = 0;
  const POLL_INTERVAL = 150;

  const INPUT_TYPES = new Set([
    "text",
    "email",
    "tel",
    "number",
    "date",
    "time",
    "url",
    "search",
    "checkbox",
    "radio"
  ]);

  // INITIALISATION GUARD
  /** Prevents duplicate message listeners during repeated injection */
  if (globalThis[SCRIPT_KEY]) return;


  // VALIDATION
  /** Verifies that the browser is still displaying the expected page */
  function validateTarget(expectedUrl, configuredUrl) {
    const current = new URL(window.location.href);
    const expected = new URL(expectedUrl);
    const configured = new URL(configuredUrl);
    if (current.href !== expected.href) {
      throw new Error("The target page has changed.");
    }
    if (current.origin !== configured.origin) {
      throw new Error("The target website does not match the configuration.");
    }
  }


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
      return INPUT_TYPES.has(element.type);
    }
    if (element instanceof HTMLTextAreaElement) return true;
    if (element instanceof HTMLSelectElement) return !element.multiple;
    return false;
  }


  /** Checks that a field is available for editing */
  function validateField(element, selector) {
    if (!isSupportedField(element)) {
      throw new Error(`Unsupported field type: ${selector}`);
    }
    if (!isVisible(element)) {
      throw new Error(`Field is not visible: ${selector}`);
    }
    if (element.matches(":disabled")) {
      throw new Error(`Field is disabled: ${selector}`);
    }
    if (element.readOnly) {
      throw new Error(`Field is read-only: ${selector}`);
    }
  }


  // ELEMENT SELECTION
  /** Retrieves all elements matching a CSS selector */
  function findElements(selector) {
    if (typeof selector !== "string" || !selector.trim()) {
      throw new Error("Missing CSS selector.");
    }
    try {
      return Array.from(document.querySelectorAll(selector));
    } catch {
      throw new Error(`Invalid CSS selector: ${selector}`);
    }
  }


  /** Retrieves a single matching HTML element */
  function findElement(selector) {
    const elements = findElements(selector);
    if (!elements.length) {
      throw new Error(`Element not found: ${selector}`);
    }
    if (elements.length > 1) {
      throw new Error(`Multiple elements found: ${selector}`);
    }
    return elements[0];
  }


  // FIELD VALUES
  /** Retrieves the current value of a supported field */
  function getFieldValue(element) {
    if (element instanceof HTMLInputElement &&
        ["checkbox", "radio"].includes(element.type)) {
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
    if (["true", "yes", "1", "on"].includes(normalised)) return true;
    if (["false", "no", "0", "off"].includes(normalised)) return false;
    throw new Error("Invalid checkbox or radio button value.");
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
      throw new Error("Requested dropdown option was not found.");
    }
    if (matches.length > 1) {
      throw new Error("Multiple dropdown options match the requested value.");
    }
    return matches[0].value;
  }


  /** Converts an instruction value to the appropriate control value */
  function resolveFieldValue(element, value) {
    if (element instanceof HTMLSelectElement) {
      return resolveSelectValue(element, value);
    }
    if (element instanceof HTMLInputElement &&
        ["checkbox", "radio"].includes(element.type)) {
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
      throw new Error(`Unable to update field property: ${property}`);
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
        ["checkbox", "radio"].includes(element.type)) {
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
    throw new Error(`Website rejected or modified the value: ${selector}`);
  }
}


  /** Checks all destination fields before modifying the website */
  function prepareInstructions(instructions) {
    if (!Array.isArray(instructions) || !instructions.length) {
      throw new Error("No population instructions supplied.");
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
          throw new Error(`Duplicate destination field: ${selector}`);
        }
        processedElements.add(element);
        const value = resolveFieldValue(element, instruction.value);
        const currentValue = getFieldValue(element);
        if (currentValue !== value &&
            instruction.overwrite_existing !== true &&
            hasExistingValue(element)) {
          throw new Error(`Field already contains data: ${selector}`);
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
      throw new Error(`No fields populated.\n${errors.join("\n")}`);
    }
    return prepared;
  }


/** Populates the website and verifies values after processing */
async function populateFields(message) {
  const prepared = prepareInstructions(message.instructions);
  let populated = 0;
  let unchanged = 0;
  for (const item of prepared) {
    try {
      validateTarget(message.expectedUrl, message.configuredUrl);
      const element = findElement(item.selector);
      if (element !== item.element) {
        throw new Error(`Destination field changed: ${item.selector}`);
      }
      validateField(element, item.selector);
      if (getFieldValue(element) !== item.currentValue) {
        throw new Error(`Field value changed during population: ${item.selector}`);
      }
      if (item.unchanged) {
        unchanged++;
        continue;
      }
      setFieldValue(element, item.value, item.selector);
      populated++;
    } catch (error) {
      throw new Error(
        `${populated} fields confirmed before interruption. ${error.message}`
      );
    }
  }
  await new Promise((resolve) => {
    setTimeout(resolve, POPULATION_SETTLE_TIME);
  });
  validateTarget(message.expectedUrl, message.configuredUrl);
  for (const item of prepared) {
    const element = findElement(item.selector);
    if (getFieldValue(element) !== item.value) {
      throw new Error(
        `Website did not retain the populated value: ${item.selector}`
      );
    }
  }
  return {
    success: true,
    populated,
    unchanged,
    total: prepared.length
  };
}


  // WORKFLOW ACTIONS
  /** Clicks a configured visible and enabled website element */
  function clickElement(step) {
    const element = findElement(step.selector);
    if (!isVisible(element)) {
      throw new Error(`Element is not visible: ${step.selector}`);
    }
    if (element.matches(":disabled") ||
        element.getAttribute("aria-disabled") === "true") {
      throw new Error(`Element is disabled: ${step.selector}`);
    }
    if (typeof element.click !== "function") {
      throw new Error(`Element does not support clicking: ${step.selector}`);
    }
    element.click();
    return { success: true };
  }


  /** Selects a configured option from a native or searchable dropdown */
  async function selectOption(message) {
    const { step } = message;
    const element = findElement(step.selector);
    validateField(element, step.selector);
    if (element instanceof HTMLSelectElement) {
      const value = resolveSelectValue(element, step.value);
      setFieldValue(element, value, step.selector);
      return { success: true, value };
    }
    if (!(element instanceof HTMLInputElement) ||
        !["text", "search"].includes(element.type) ||
        element.getAttribute("role") !== "combobox") {
      throw new Error(`Element is not a supported dropdown: ${step.selector}`);
    }
    if (typeof step.option_selector !== "string" ||
        !step.option_selector.trim()) {
      throw new Error("Missing dropdown option selector.");
    }
    if (typeof step.selected_selector !== "string" ||
        !step.selected_selector.trim()) {
      throw new Error("Missing selected value selector.");
    }
    const requested = String(step.value ?? "").trim();
    if (!requested) {
      throw new Error("Dropdown selection value is missing.");
    }
    const timeout = Number.isInteger(message.timeout) && message.timeout > 0
      ? message.timeout
      : DEFAULT_TIMEOUT;
    const deadline = Date.now() + timeout;
    let selected = findElements(step.selected_selector).filter(isVisible);
    if (selected.length > 1) {
      throw new Error("Multiple selected value elements found.");
    }
    if (selected[0]?.textContent.trim() === requested) {
      return { success: true, value: requested };
    }
    element.focus({ preventScroll: true });
    setNativeValue(element, "value", requested);
    dispatchFieldEvents(element);
    let clicked = false;
    while (true) {
      validateTarget(message.expectedUrl, message.configuredUrl);
      const input = findElement(step.selector);
      if (clicked) {
        selected = findElements(step.selected_selector).filter(isVisible);
        if (selected.length > 1) {
          throw new Error("Multiple selected value elements found.");
        }
        if (selected[0]?.textContent.trim() === requested &&
            input.getAttribute("aria-expanded") !== "true") {
          return { success: true, value: requested };
        }
      } else {
        const options = findElements(step.option_selector).filter((option) =>
          isVisible(option) &&
          !option.matches(":disabled") &&
          option.getAttribute("aria-disabled") !== "true" &&
          option.textContent.trim() === requested
        );
        if (options.length > 1) {
          throw new Error(`Multiple dropdown options match: ${requested}`);
        }
        if (options.length === 1) {
          if (typeof options[0].click !== "function") {
            throw new Error("Dropdown option does not support clicking.");
          }
          options[0].click();
          clicked = true;
        }
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(clicked
          ? `Unable to verify selected dropdown value: ${requested}`
          : `Requested dropdown option was not found: ${requested}`);
      }
      await new Promise((resolve) => {
        setTimeout(resolve, Math.min(POLL_INTERVAL, remaining));
      });
    }
  }

  /** Reads a configured field value, text or HTML attribute */
  function readElement(step) {
    const element = findElement(step.selector);
    if (!isVisible(element)) {
      throw new Error(`Element is not visible: ${step.selector}`);
    }
    if (element instanceof HTMLInputElement &&
        ["password", "hidden", "file"].includes(element.type)) {
      throw new Error("Reading this field type is unsupported.");
    }
    let value;
    if (step.attribute) {
      value = element.getAttribute(step.attribute);
      if (value === null) {
        throw new Error(`Attribute not found: ${step.attribute}`);
      }
    } else if (isSupportedField(element)) {
      value = getFieldValue(element);
    } else {
      value = element.textContent.trim();
    }
    return {
      success: true,
      value
    };
  }


  /** Waits for an element to become visible or disappear */
  async function waitForElement(message, visible) {
    const selector = message.step.selector;
    const timeout = Number.isInteger(message.timeout) && message.timeout > 0
      ? message.timeout
      : DEFAULT_TIMEOUT;
    const deadline = Date.now() + timeout;
    while (true) {
      validateTarget(message.expectedUrl, message.configuredUrl);
      const elements = findElements(selector);
      const found = elements.some((element) => isVisible(element));
      if (found === visible) {
        return { success: true };
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(`Timeout waiting for element: ${selector}`);
      }
      await new Promise((resolve) => {
        setTimeout(resolve, Math.min(POLL_INTERVAL, remaining));
      });
    }
  }


  // EXECUTION
/** Routes content actions to their respective handlers */
async function executeAction(message) {
  validateTarget(message.expectedUrl, message.configuredUrl);
  switch (message.action) {
    case "populate":
      return populateFields(message);
    case "click":
      return clickElement(message.step);
    case "select":
      return selectOption(message);
    case "read":
      return readElement(message.step);
    case "wait_for":
      return waitForElement(message, true);
    case "wait_until_gone":
      return waitForElement(message, false);
    default:
      throw new Error(`Unsupported content action: ${message.action}`);
  }
}


  // MESSAGES
  /** Handles instructions received from the extension background script */
  function onMessage(message, sender, sendResponse) {
    if (sender.id !== EXTENSION.runtime.id) return false;
    if (!message || message.type !== "content:execute") return false;
    executeAction(message)
      .then(function (response) {
        sendResponse(response);
      })
      .catch(function (error) {
        sendResponse({
          success: false,
          error: error.message
        });
      });
    return true;
  }


  // INITIALISE
  /** Registers the content script message listener once per document */
  EXTENSION.runtime.onMessage.addListener(onMessage);
  globalThis[SCRIPT_KEY] = true;
})();