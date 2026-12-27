// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const {
  CSS_CLASSES,
  EVENTS,
  STATE_EVENTS,
  STATE_KEYS,
  STATUS_TYPES,
  WORKFLOWS,
  WORKFLOW_ACTIONS,
  WORKFLOW_MESSAGES
} = globalThis.WebFormFillerConstants;


// BUILD
/** Determines whether a workflow requires an existing website connection */
function requiresConnection(button) {
  for (const step of button.steps) {
    if (WORKFLOWS.CONNECTION_FREE_ACTIONS.includes(step.action)) continue;
    if (step.action === WORKFLOW_ACTIONS.OPEN_TAB) return false;
    return true;
  }
  return false;
}


/** Determines the configured or default button appearance */
function getButtonStyle(button) {
  if (button.style) return button.style;
  if (button.steps.length === 1 && button.steps[0].action === WORKFLOW_ACTIONS.CLEAR) {
    return CSS_CLASSES.SECONDARY_BUTTON;
  }
  return CSS_CLASSES.PRIMARY_BUTTON;
}


/** Creates a workflow button from its configuration */
function createWorkflowButton(config) {
  const button = el("button", CSS_CLASSES.WORKFLOW_BUTTON, config.label);
  button.type = "button";
  button.classList.add(getButtonStyle(config));
  if (config.description) button.title = config.description;
  return button;
}


// PANE
/** Builds the workflow pane and registers its configured buttons */
export function buildWorkflowPane(settings, api) {
  const { events, state, workflowManager, formApi } = api;
  const host = el("section", CSS_CLASSES.WORKFLOW_PANE);
  const actions = el("div", CSS_CLASSES.WORKFLOW_ACTIONS);
  const buttons = [];
  const cleanups = [];
  let destroyed = false;
  if (settings.title) renderHostTitle(host, settings.title);
  host.appendChild(actions);


  // BUTTON STATE
  /** Updates button availability using connection and workflow state */
  function refreshButtons() {
    const running = state.get(STATE_KEYS.WORKFLOW_RUNNING) === true;
    const connected = Number.isInteger(state.get(STATE_KEYS.TAB_ID));
    for (const item of buttons) {
      const requiresTab = requiresConnection(item.config);
      const disabled = item.config.enabled === false;
      item.element.disabled = running || disabled || (requiresTab && !connected);
      if (requiresTab && !connected) {
        item.element.title = WORKFLOW_MESSAGES.CONNECT_FIRST;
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
      events.emit(EVENTS.STATUS_CHANGED, {
        message: error.message,
        type: STATUS_TYPES.ERROR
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
  cleanups.push(events.on(STATE_EVENTS.WORKFLOW_RUNNING_CHANGED, refreshButtons));
  cleanups.push(events.on(STATE_EVENTS.TAB_ID_CHANGED, refreshButtons));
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
