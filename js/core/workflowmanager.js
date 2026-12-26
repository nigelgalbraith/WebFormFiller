// IMPORTS
import { isValidString } from "./helpers.js";
import {
  getWebsiteConfig,
  getWorkflowSettings
} from "./configmanager.js";
import { mapForm, resolveValue } from "./fieldmapper.js";

// CONSTANTS
const BROWSER_ACTIONS = new Set([
  "click",
  "wait_for",
  "wait_until_gone",
  "select",
  "read",
  "navigate",
  "focus_tab",
  "open_tab"
]);

const SELECTOR_ACTIONS = new Set([
  "click",
  "wait_for",
  "wait_until_gone",
  "select",
  "read"
]);

const LOCAL_ACTIONS = new Set([
  "validate",
  "populate",
  "clear",
  "confirm"
]);

// VALIDATION
/** Validates a workflow step before execution */
function validateStep(step) {
  if (!step || !isValidString(step.action)) {
    throw new Error("Invalid workflow step.");
  }
  if (!LOCAL_ACTIONS.has(step.action) && !BROWSER_ACTIONS.has(step.action)) {
    throw new Error(`Unsupported workflow action: ${step.action}`);
  }
  if (SELECTOR_ACTIONS.has(step.action) && !isValidString(step.selector)) {
    throw new Error(`Missing selector for action: ${step.action}`);
  }
  if (step.action === "navigate" && !isValidString(step.url)) {
    throw new Error("Navigation URL is missing.");
  }
  if (step.action === "select" && !isValidString(step.value)) {
    throw new Error("Selection value is missing.");
  }
  if (step.action === "read" && !isValidString(step.store_as)) {
    throw new Error("Storage name is missing for read action.");
  }
  if (step.action === "populate" &&
      step.group !== undefined &&
      !isValidString(step.group)) {
    throw new Error("Invalid population group.");
  }
  if (step.timeout !== undefined &&
      (!Number.isInteger(step.timeout) || step.timeout <= 0)) {
    throw new Error(`Invalid timeout for action: ${step.action}`);
  }
}


/** Validates all workflow steps before any action is performed */
function validateWorkflow(button) {
  if (!button || !isValidString(button.label)) {
    throw new Error("Invalid workflow button.");
  }
  if (!Array.isArray(button.steps) || !button.steps.length) {
    throw new Error(`No workflow steps configured for ${button.label}.`);
  }
  for (const step of button.steps) {
    validateStep(step);
  }
}


// STATUS
/** Publishes a status message to subscribed panes */
function publishStatus(events, message, type = "info") {
  events.emit("status:changed", { message, type });
}


// BROWSER COMMUNICATION
/** Sends a message to the browser extension and validates its response */
async function sendBackgroundMessage(message, action) {
  const extension = globalThis.browser || globalThis.chrome;
  if (!extension?.runtime?.sendMessage) {
    throw new Error("Browser extension is unavailable.");
  }
  const response = await extension.runtime.sendMessage(message);
  if (!response) {
    throw new Error(`No response received for action: ${action}`);
  }
  if (!response.success) {
    throw new Error(response.error || `Action failed: ${action}`);
  }
  return response;
}


/** Sends an action to the browser extension */
async function executeBrowserAction(action, payload) {
  return sendBackgroundMessage({
    type: "workflow:execute",
    action,
    ...payload
  }, action);
}


// TAB MANAGEMENT
/** Opens and connects a new tab using the active website configuration */
async function openTargetTab(context) {
  const websiteConfig = getWebsiteConfig();
  if (!websiteConfig || !isValidString(websiteConfig.url)) {
    throw new Error("No valid website configuration loaded.");
  }
  context.tabId = null;
  context.state.set("targetTab", null);
  context.state.set("tabId", null);
  const response = await sendBackgroundMessage({
    type: "target:connect",
    websiteConfig
  }, "open_tab");
  const targetTab = response.targetTab;
  if (!targetTab || !Number.isInteger(targetTab.id)) {
    throw new Error("Failed to connect to the new website tab.");
  }
  context.tabId = targetTab.id;
  context.state.set("targetTab", targetTab);
  context.state.set("tabId", targetTab.id);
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
    case "validate": {
      if (!validateForm()) {
        throw new Error("Please correct the highlighted fields.");
      }
      return { success: true };
    }
    case "clear": {
      clearForm();
      return { success: true };
    }
    case "confirm": {
      const message = resolved.message || "Continue with this action?";
      return {
        success: true,
        cancelled: !window.confirm(message)
      };
    }
    case "open_tab": {
      return openTargetTab(context);
    }
    case "populate": {
      if (!Number.isInteger(tabId)) {
        throw new Error("No target website connected.");
      }
      const instructions = mapForm(formId, values, resolved.group);
      if (!instructions.length) {
        throw new Error("No fields available to populate.");
      }
      return executeBrowserAction("populate", {
        tabId,
        instructions,
        timeout
      });
    }
    default: {
      if (!Number.isInteger(tabId)) {
        throw new Error("No target website connected.");
      }
      const response = await executeBrowserAction(resolved.action, {
        tabId,
        step: resolved,
        timeout
      });
      if (resolved.action === "read") {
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
    state.set("workflowRunning", true);
    try {
      validateWorkflow(button);
      const formId = state.get("formId");
      const tabId = state.get("tabId");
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
        const message = button.confirm_message || `Continue with ${button.label}?`;
        if (!window.confirm(message)) {
          publishStatus(events, "Workflow cancelled.", "info");
          return false;
        }
      }
      const errors = [];
      for (let index = 0; index < button.steps.length; index++) {
        if (destroyed) return false;
        const step = button.steps[index];
        const progress = `Step ${index + 1} of ${button.steps.length}`;
        publishStatus(events, `${progress} — ${step.action}`);
        try {
          const result = await executeStep(step, context);
          if (result?.cancelled) {
            publishStatus(events, "Workflow cancelled.", "info");
            return false;
          }
        } catch (error) {
          const message = `${progress} — ${error.message}`;
          if (settings.stop_on_error !== false ||
              step.action === "validate" ||
              step.action === "open_tab") {
            throw new Error(message);
          }
          errors.push(message);
        }
      }
      if (destroyed) return false;
      if (errors.length) {
        publishStatus(events, errors.join("\n"), "warning");
        return false;
      }
      publishStatus(events, `${button.label} completed successfully.`, "success");
      return true;
    } catch (error) {
      if (!destroyed) {
        publishStatus(events, error.message, "error");
      }
      return false;
    } finally {
      running = false;
      if (!destroyed) state.set("workflowRunning", false);
    }
  }


  /** Prevents further workflow execution */
  function destroy() {
    destroyed = true;
  }


  return { execute, isRunning, destroy };
}