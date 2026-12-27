// IMPORTS
import "./constants.js";
import { isValidString, sendBackgroundMessage } from "./helpers.js";
import {
  getWebsiteConfig,
  getWorkflowSettings
} from "./configManager.js";
import { mapForm, resolveValue } from "./fieldMapper.js";

// CONSTANTS
const {
  BROWSER_MESSAGES,
  CONFIRMATION_MESSAGES,
  ERROR_MESSAGES,
  EVENTS,
  STATE_KEYS,
  STATUS_SETTINGS,
  STATUS_TYPES,
  WORKFLOWS,
  WORKFLOW_ACTIONS,
  WORKFLOW_MESSAGES
} = globalThis.WebFormFillerConstants;


// VALIDATION
/** Validates a workflow step before execution */
function validateStep(step) {
  if (!step || !isValidString(step.action)) {
    throw new Error(ERROR_MESSAGES.INVALID_WORKFLOW_STEP);
  }
  if (!WORKFLOWS.LOCAL_ACTIONS.includes(step.action) && !WORKFLOWS.BROWSER_ACTIONS.includes(step.action)) {
    throw new Error(ERROR_MESSAGES.UNSUPPORTED_WORKFLOW_ACTION(step.action));
  }
  if (WORKFLOWS.SELECTOR_ACTIONS.includes(step.action) && !isValidString(step.selector)) {
    throw new Error(ERROR_MESSAGES.MISSING_SELECTOR_FOR_ACTION(step.action));
  }
  if (step.action === WORKFLOW_ACTIONS.NAVIGATE && !isValidString(step.url)) {
    throw new Error(ERROR_MESSAGES.NAVIGATION_URL_IS_MISSING);
  }
  if (step.action === WORKFLOW_ACTIONS.SELECT && !isValidString(step.value)) {
    throw new Error(ERROR_MESSAGES.SELECTION_VALUE_IS_MISSING);
  }
  if (step.action === WORKFLOW_ACTIONS.READ && !isValidString(step.store_as)) {
    throw new Error(ERROR_MESSAGES.STORAGE_NAME_IS_MISSING_FOR_READ_ACTION);
  }
  if (step.action === WORKFLOW_ACTIONS.POPULATE &&
      step.group !== undefined &&
      !isValidString(step.group)) {
    throw new Error(ERROR_MESSAGES.INVALID_POPULATION_GROUP);
  }
  if (step.timeout !== undefined &&
      (!Number.isInteger(step.timeout) || step.timeout <= 0)) {
    throw new Error(ERROR_MESSAGES.INVALID_TIMEOUT_FOR_ACTION(step.action));
  }
}


/** Validates all workflow steps before any action is performed */
function validateWorkflow(button) {
  if (!button || !isValidString(button.label)) {
    throw new Error(ERROR_MESSAGES.INVALID_WORKFLOW_BUTTON);
  }
  if (!Array.isArray(button.steps) || !button.steps.length) {
    throw new Error(ERROR_MESSAGES.NO_WORKFLOW_STEPS_CONFIGURED_FOR(button.label));
  }
  for (const step of button.steps) {
    validateStep(step);
  }
}


// STATUS
/** Publishes a status message to subscribed panes */
function publishStatus(events, message, type = STATUS_SETTINGS.DEFAULT) {
  events.emit(EVENTS.STATUS_CHANGED, { message, type });
}


// BROWSER COMMUNICATION
/** Sends an action to the browser extension */
async function executeBrowserAction(action, payload) {
  return sendBackgroundMessage({
    type: BROWSER_MESSAGES.WORKFLOW_EXECUTE,
    action,
    ...payload
  }, action);
}


// TAB MANAGEMENT
/** Opens and connects a new tab using the active website configuration */
async function openTargetTab(context) {
  const websiteConfig = getWebsiteConfig();
  if (!websiteConfig || !isValidString(websiteConfig.url)) {
    throw new Error(ERROR_MESSAGES.NO_VALID_WEBSITE_CONFIGURATION_LOADED);
  }
  context.tabId = null;
  context.state.set(STATE_KEYS.TARGET_TAB, null);
  context.state.set(STATE_KEYS.TAB_ID, null);
  const response = await sendBackgroundMessage({
    type: BROWSER_MESSAGES.TARGET_CONNECT,
    websiteConfig,
    forceNewTab: true
  }, WORKFLOW_ACTIONS.OPEN_TAB);
  const targetTab = response.targetTab;
  if (!targetTab || !Number.isInteger(targetTab.id)) {
    throw new Error(ERROR_MESSAGES.FAILED_TO_CONNECT_TO_THE_NEW_WEBSITE_TAB);
  }
  context.tabId = targetTab.id;
  context.state.set(STATE_KEYS.TARGET_TAB, targetTab);
  context.state.set(STATE_KEYS.TAB_ID, targetTab.id);
  return response;
}


// EXECUTION
/** Resolves configured values using form and workflow data */
function resolveStep(step, values) {
  const resolved = { ...step };
  if (typeof resolved.value === "string") {
    resolved.value = resolveValue(resolved.value, values);
  }
  if (typeof resolved.url === "string") {
    resolved.url = resolveValue(resolved.url, values);
  }
  if (typeof resolved.message === "string") {
    resolved.message = resolveValue(resolved.message, values);
  }
  return resolved;
}


/** Executes a single configured workflow step */
async function executeStep(step, context) {
  const {
    formId,
    tabId,
    settings,
    variables,
    getValues,
    validateForm,
    clearForm
  } = context;
  const values = { ...getValues(), ...variables };
  const resolved = resolveStep(step, values);
  const timeout = resolved.timeout ?? settings.default_timeout;
  switch (resolved.action) {
    case WORKFLOW_ACTIONS.VALIDATE: {
      if (!validateForm()) {
        throw new Error(ERROR_MESSAGES.PLEASE_CORRECT_THE_HIGHLIGHTED_FIELDS);
      }
      return { success: true };
    }
    case WORKFLOW_ACTIONS.CLEAR: {
      clearForm();
      return { success: true };
    }
    case WORKFLOW_ACTIONS.CONFIRM: {
      const message = resolved.message || CONFIRMATION_MESSAGES.DEFAULT_CONFIRM;
      return {
        success: true,
        cancelled: !window.confirm(message)
      };
    }
    case WORKFLOW_ACTIONS.OPEN_TAB: {
      return openTargetTab(context);
    }
    case WORKFLOW_ACTIONS.POPULATE: {
      if (!Number.isInteger(tabId)) {
        throw new Error(ERROR_MESSAGES.NO_TARGET_WEBSITE_CONNECTED);
      }
      const instructions = mapForm(formId, values, resolved.group);
      if (!instructions.length) {
        throw new Error(ERROR_MESSAGES.NO_FIELDS_AVAILABLE_TO_POPULATE);
      }
      return executeBrowserAction(WORKFLOW_ACTIONS.POPULATE, {
        tabId,
        instructions,
        timeout
      });
    }
    default: {
      if (!Number.isInteger(tabId)) {
        throw new Error(ERROR_MESSAGES.NO_TARGET_WEBSITE_CONNECTED);
      }
      const response = await executeBrowserAction(resolved.action, {
        tabId,
        step: resolved,
        timeout
      });
      if (resolved.action === WORKFLOW_ACTIONS.NAVIGATE) {
        context.state.set(STATE_KEYS.TARGET_TAB, response.targetTab);
        context.state.set(STATE_KEYS.TAB_ID, response.targetTab.id);
      }
      if (resolved.action === WORKFLOW_ACTIONS.READ) {
        variables[resolved.store_as] = response.value;
      }
      return response;
    }
  }
}


// BUILD
/** Creates a workflow manager for the current application page */
export function createWorkflowManager({ events, state }) {
  let running = false;
  let destroyed = false;


  /** Reports whether a workflow is currently executing */
  function isRunning() {
    return running;
  }


  /** Executes the workflow associated with a configured button */
  async function execute(button, formApi) {
    if (destroyed || running) return false;
    running = true;
    state.set(STATE_KEYS.WORKFLOW_RUNNING, true);
    try {
      validateWorkflow(button);
      const formId = state.get(STATE_KEYS.FORM_ID);
      const tabId = state.get(STATE_KEYS.TAB_ID);
      const settings = getWorkflowSettings(formId);
      const context = {
        formId,
        tabId,
        state,
        settings,
        variables: Object.create(null),
        getValues: formApi.getValues,
        validateForm: formApi.validateForm,
        clearForm: formApi.clearForm
      };
      if (button.confirm) {
        const message = button.confirm_message || CONFIRMATION_MESSAGES.CONFIRM(button.label);
        if (!window.confirm(message)) {
          publishStatus(events, WORKFLOW_MESSAGES.CANCELLED, STATUS_SETTINGS.DEFAULT);
          return false;
        }
      }
      const errors = [];
      for (let index = 0; index < button.steps.length; index++) {
        if (destroyed) return false;
        const step = button.steps[index];
        const progress = WORKFLOW_MESSAGES.PROGRESS(index + 1, button.steps.length);
        publishStatus(events, `${progress} — ${step.action}`);
        try {
          const result = await executeStep(step, context);
          if (result?.cancelled) {
            publishStatus(events, WORKFLOW_MESSAGES.CANCELLED, STATUS_SETTINGS.DEFAULT);
            return false;
          }
        } catch (error) {
          const message = `${progress} — ${error.message}`;
          if (settings.stop_on_error !== false ||
              step.action === WORKFLOW_ACTIONS.VALIDATE ||
              step.action === WORKFLOW_ACTIONS.OPEN_TAB) {
            throw new Error(message);
          }
          errors.push(message);
        }
      }
      if (destroyed) return false;
      if (errors.length) {
        publishStatus(events, errors.join("\n"), STATUS_TYPES.WARNING);
        return false;
      }
      publishStatus(events, WORKFLOW_MESSAGES.COMPLETED(button.label), STATUS_TYPES.SUCCESS);
      return true;
    } catch (error) {
      if (!destroyed) {
        publishStatus(events, error.message, STATUS_TYPES.ERROR);
      }
      return false;
    } finally {
      running = false;
      if (!destroyed) state.set(STATE_KEYS.WORKFLOW_RUNNING, false);
    }
  }


  /** Prevents further workflow execution */
  function destroy() {
    destroyed = true;
  }
  return { execute, isRunning, destroy };
}
