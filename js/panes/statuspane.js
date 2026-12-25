// IMPORTS
import { el } from "../core/helpers.js";

// STATE
const PANE_CLASS = "pane pane-host--status";
const MESSAGE_CLASS = "status-message";
const DEFAULT_MESSAGE = "Ready";
const DEFAULT_TYPE = "info";
const STATUS_TYPES = new Set([
  "info",
  "success",
  "warning",
  "error"
]);

// BUILD
/** Creates the application status message element */
function createStatusMessage() {
  const message = el("div", MESSAGE_CLASS);
  message.setAttribute("role", "status");
  message.setAttribute("aria-live", "polite");
  message.setAttribute("aria-atomic", "true");
  return message;
}


// PANE
/** Builds the status pane and subscribes to application status events */
export function buildStatusPane(settings = {}, api) {
  const { events } = api;
  const host = el("section", PANE_CLASS);
  const message = createStatusMessage();
  const defaultMessage = settings.message || DEFAULT_MESSAGE;
  host.appendChild(message);

  // STATUS
  /** Updates the displayed message and its associated status colour */
  function setStatus(text, type = DEFAULT_TYPE) {
    const statusType = STATUS_TYPES.has(type) ? type : DEFAULT_TYPE;
    message.className = MESSAGE_CLASS;
    message.classList.add(statusType);
    message.textContent = text || defaultMessage;
  }

  /** Restores the default application status */
  function clearStatus() {
    setStatus(defaultMessage, DEFAULT_TYPE);
  }

  // EVENTS
  /** Handles status updates from other application components */
  function onStatusChange(event) {
    const { message: text, type } = event.detail;
    setStatus(text, type);
  }

  // INITIALISE
  const offStatusChange = events.on("status:changed", onStatusChange);
  const offStatusClear = events.on("status:clear", clearStatus);
  clearStatus();

  // CLEANUP
  /** Removes application status event subscriptions */
  function destroy() {
    offStatusChange();
    offStatusClear();
  }

  return { node: host, setStatus, clearStatus, destroy };
}