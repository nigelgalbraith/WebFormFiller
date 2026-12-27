//==================================================
// WEB FORM FILLER - CONTENT SCRIPT
//==================================================
(() => {
  "use strict";
  // CONSTANTS
  const {
    BROWSER_MESSAGES,
    BROWSER_SETTINGS,
    ERROR_MESSAGES,
    FIELD_SETTINGS,
    TIMEOUTS,
    WORKFLOW_ACTIONS
  } = globalThis.WebFormFillerConstants;
  const {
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
  } = globalThis.WebFormFillerWebsiteFields;
  // STATE
  const EXTENSION = globalThis.browser || globalThis.chrome;
  // INITIALISATION GUARD
  /** Prevents duplicate message listeners during repeated injection */
  if (globalThis[BROWSER_SETTINGS.CONTENT_SCRIPT_KEY]) return;


  // VALIDATION
  /** Verifies that the browser is still displaying the expected page */
  function validateTarget(expectedUrl, configuredUrl) {
    const current = new URL(window.location.href);
    const expected = new URL(expectedUrl);
    const configured = new URL(configuredUrl);
    if (current.href !== expected.href) {
      throw new Error(ERROR_MESSAGES.THE_TARGET_PAGE_HAS_CHANGED);
    }
    if (current.origin !== configured.origin) {
      throw new Error(ERROR_MESSAGES.THE_TARGET_WEBSITE_DOES_NOT_MATCH_THE_CONFIGURATION);
    }
  }


  // FIELD POPULATION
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
          throw new Error(ERROR_MESSAGES.DESTINATION_FIELD_CHANGED(item.selector));
        }
        validateField(element, item.selector);
        if (getFieldValue(element) !== item.currentValue) {
          throw new Error(ERROR_MESSAGES.FIELD_VALUE_CHANGED_DURING_POPULATION(item.selector));
        }
        if (item.unchanged) {
          unchanged++;
          continue;
        }
        setFieldValue(element, item.value, item.selector);
        populated++;
      } catch (error) {
        throw new Error(
          ERROR_MESSAGES.POPULATION_INTERRUPTED(populated, error.message)
        );
      }
    }
    await new Promise((resolve) => {
      setTimeout(resolve, TIMEOUTS.POPULATION_SETTLE_TIME);
    });
    validateTarget(message.expectedUrl, message.configuredUrl);
    for (const item of prepared) {
      const element = findElement(item.selector);
      if (getFieldValue(element) !== item.value) {
        throw new Error(
          ERROR_MESSAGES.WEBSITE_DID_NOT_RETAIN_THE_POPULATED_VALUE(item.selector)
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
      throw new Error(ERROR_MESSAGES.ELEMENT_IS_NOT_VISIBLE(step.selector));
    }
    if (element.matches(":disabled") ||
        element.getAttribute("aria-disabled") === "true") {
      throw new Error(ERROR_MESSAGES.ELEMENT_IS_DISABLED(step.selector));
    }
    if (typeof element.click !== "function") {
      throw new Error(ERROR_MESSAGES.ELEMENT_DOES_NOT_SUPPORT_CLICKING(step.selector));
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
        !FIELD_SETTINGS.SEARCHABLE_INPUT_TYPES.includes(element.type) ||
        element.getAttribute("role") !== "combobox") {
      throw new Error(ERROR_MESSAGES.ELEMENT_IS_NOT_A_SUPPORTED_DROPDOWN(step.selector));
    }
    if (typeof step.option_selector !== "string" ||
        !step.option_selector.trim()) {
      throw new Error(ERROR_MESSAGES.MISSING_DROPDOWN_OPTION_SELECTOR);
    }
    if (typeof step.selected_selector !== "string" ||
        !step.selected_selector.trim()) {
      throw new Error(ERROR_MESSAGES.MISSING_SELECTED_VALUE_SELECTOR);
    }
    const requested = String(step.value ?? "").trim();
    if (!requested) {
      throw new Error(ERROR_MESSAGES.DROPDOWN_SELECTION_VALUE_IS_MISSING);
    }
    const deadline = Date.now() + message.timeout;
    let selected = findElements(step.selected_selector).filter(isVisible);
    if (selected.length > 1) {
      throw new Error(ERROR_MESSAGES.MULTIPLE_SELECTED_VALUE_ELEMENTS_FOUND);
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
          throw new Error(ERROR_MESSAGES.MULTIPLE_SELECTED_VALUE_ELEMENTS_FOUND);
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
          throw new Error(ERROR_MESSAGES.MULTIPLE_DROPDOWN_OPTIONS_MATCH(requested));
        }
        if (options.length === 1) {
          if (typeof options[0].click !== "function") {
            throw new Error(ERROR_MESSAGES.DROPDOWN_OPTION_DOES_NOT_SUPPORT_CLICKING);
          }
          options[0].click();
          clicked = true;
        }
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(clicked
          ? ERROR_MESSAGES.UNABLE_TO_VERIFY_SELECTED_DROPDOWN_VALUE(requested)
          : ERROR_MESSAGES.REQUESTED_DROPDOWN_OPTION_WAS_NOT_FOUND_PREFIX(requested));
      }
      await new Promise((resolve) => {
        setTimeout(resolve, Math.min(TIMEOUTS.POLL_INTERVAL, remaining));
      });
    }
  }


  /** Reads a configured field value, text or HTML attribute */
  function readElement(step) {
    const element = findElement(step.selector);
    if (!isVisible(element)) {
      throw new Error(ERROR_MESSAGES.ELEMENT_IS_NOT_VISIBLE(step.selector));
    }
    if (element instanceof HTMLInputElement &&
        FIELD_SETTINGS.UNREADABLE_INPUT_TYPES.includes(element.type)) {
      throw new Error(ERROR_MESSAGES.READING_THIS_FIELD_TYPE_IS_UNSUPPORTED);
    }
    let value;
    if (step.attribute) {
      value = element.getAttribute(step.attribute);
      if (value === null) {
        throw new Error(ERROR_MESSAGES.ATTRIBUTE_NOT_FOUND(step.attribute));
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
    const deadline = Date.now() + message.timeout;
    while (true) {
      validateTarget(message.expectedUrl, message.configuredUrl);
      const elements = findElements(selector);
      const found = elements.some((element) => isVisible(element));
      if (found === visible) {
        return { success: true };
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(ERROR_MESSAGES.TIMEOUT_WAITING_FOR_ELEMENT(selector));
      }
      await new Promise((resolve) => {
        setTimeout(resolve, Math.min(TIMEOUTS.POLL_INTERVAL, remaining));
      });
    }
  }


  // EXECUTION
  /** Routes content actions to their respective handlers */
  async function executeAction(message) {
    validateTarget(message.expectedUrl, message.configuredUrl);
    if (!Number.isInteger(message.timeout) || message.timeout <= 0) {
      throw new Error(ERROR_MESSAGES.INVALID_WORKFLOW_TIMEOUT);
    }
    switch (message.action) {
      case WORKFLOW_ACTIONS.POPULATE:
        return populateFields(message);
      case WORKFLOW_ACTIONS.CLICK:
        return clickElement(message.step);
      case WORKFLOW_ACTIONS.SELECT:
        return selectOption(message);
      case WORKFLOW_ACTIONS.READ:
        return readElement(message.step);
      case WORKFLOW_ACTIONS.WAIT_FOR:
        return waitForElement(message, true);
      case WORKFLOW_ACTIONS.WAIT_UNTIL_GONE:
        return waitForElement(message, false);
      default:
        throw new Error(ERROR_MESSAGES.UNSUPPORTED_CONTENT_ACTION(message.action));
    }
  }


  // MESSAGES
  /** Handles instructions received from the extension background script */
  function onMessage(message, sender, sendResponse) {
    if (sender.id !== EXTENSION.runtime.id) return false;
    if (!message || message.type !== BROWSER_MESSAGES.CONTENT_EXECUTE) return false;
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
  globalThis[BROWSER_SETTINGS.CONTENT_SCRIPT_KEY] = true;
})();