// IMPORTS
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const PANE_CLASS = "pane pane-host--workflow";
const ACTIONS_CLASS = "workflow-actions";
const BUTTON_CLASS = "workflow-button";
const LOCAL_ACTIONS = new Set([
  "clear",
  "validate",
  "confirm"
]);

// BUILD
/** Determines whether a workflow requires an existing website connection */
function requiresConnection(button) {
  for (const step of button.steps) {
    if (LOCAL_ACTIONS.has(step.action)) continue;
    if (step.action === "open_tab") return false;
    return true;
  }
  return false;
}


/** Determines the configured or default button appearance */
function getButtonStyle(button) {
  if (button.style) return button.style;
  if (button.steps.length === 1 && button.steps[0].action === "clear") {
    return "secondary";
  }
  return "primary";
}


/** Creates a workflow button from its configuration */
function createWorkflowButton(config) {
  const button = el("button", BUTTON_CLASS, config.label);
  button.type = "button";
  button.classList.add(getButtonStyle(config));
  if (config.description) button.title = config.description;
  return button;
}


// PANE
/** Builds the workflow pane and registers its configured buttons */
export function buildWorkflowPane(settings, api) {
  const { events, state, workflowManager, formApi } = api;
  const host = el("section", PANE_CLASS);
  const actions = el("div", ACTIONS_CLASS);
  const buttons = [];
  const cleanups = [];
  let destroyed = false;
  if (settings.title) renderHostTitle(host, settings.title);
  host.appendChild(actions);

  // BUTTON STATE
  /** Updates button availability using connection and workflow state */
  function refreshButtons() {
    const running = state.get("workflowRunning") === true;
    const connected = Number.isInteger(state.get("tabId"));
    for (const item of buttons) {
      const requiresTab = requiresConnection(item.config);
      const disabled = item.config.enabled === false;
      item.element.disabled = running || disabled || (requiresTab && !connected);
      if (requiresTab && !connected) {
        item.element.title = "Connect to the configured website first.";
      } else {
        item.element.title = item.config.description || "";
      }
    }
  }

  // EXECUTION
  /** Executes the selected workflow using the current form interface */
  async function executeWorkflow(config) {
    if (destroyed || workflowManager.isRunning()) return;
    try {
      await workflowManager.execute(config, formApi);
    } catch (error) {
      if (destroyed) return;
      events.emit("status:changed", {
        message: error.message,
        type: "error"
      });
    }
  }

  // EVENTS
  /** Registers a workflow button and its click handler */
  function registerButton(config) {
    const button = createWorkflowButton(config);
    const onClick = function () {
      executeWorkflow(config);
    };
    button.addEventListener("click", onClick);
    buttons.push({
      element: button,
      config
    });
    actions.appendChild(button);
    cleanups.push(function () {
      button.removeEventListener("click", onClick);
    });
  }

  // INITIALISE
  /** Generates buttons in their configured display order */
  for (const config of settings.buttons) {
    if (config.visible === false) continue;
    registerButton(config);
  }
  cleanups.push(events.on("state:changed:workflowRunning", refreshButtons));
  cleanups.push(events.on("state:changed:tabId", refreshButtons));
  host.hidden = buttons.length === 0;
  refreshButtons();

  // CLEANUP
  /** Removes button handlers and event subscriptions */
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    for (let index = cleanups.length - 1; index >= 0; index--) {
      cleanups[index]();
    }
    cleanups.length = 0;
    buttons.length = 0;
  }

  return { node: host, refreshButtons, destroy };
}