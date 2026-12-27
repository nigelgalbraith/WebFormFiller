// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";

// CONSTANTS
const {
  CSS_CLASSES,
  EVENTS,
  STATUS_MESSAGES,
  STATUS_SETTINGS
} = globalThis.WebFormFillerConstants;


// BUILD
/** Creates the application status message element */
function createStatusMessage() {
  const message = el("div", CSS_CLASSES.STATUS_MESSAGE);
  message.setAttribute("role", "status");
  message.setAttribute("aria-live", "polite");
  message.setAttribute("aria-atomic", "true");
  return message;
}


// PANE
/** Builds the status pane and subscribes to application status events */
export function buildStatusPane(settings = {}, api) {
  const { events } = api;
  const host = el("section", CSS_CLASSES.STATUS_PANE);
  const message = createStatusMessage();
  const defaultMessage = settings.message || STATUS_MESSAGES.READY;
  host.appendChild(message);


  // STATUS
  /** Updates the displayed message and its associated status colour */
  function setStatus(text, type = STATUS_SETTINGS.DEFAULT) {
    const statusType = STATUS_SETTINGS.ALLOWED.includes(type) ? type : STATUS_SETTINGS.DEFAULT;
    message.className = CSS_CLASSES.STATUS_MESSAGE;
    message.classList.add(statusType);
    message.textContent = text || defaultMessage;
  }


  /** Restores the default application status */
  function clearStatus() {
    setStatus(defaultMessage, STATUS_SETTINGS.DEFAULT);
  }


  // EVENTS
  /** Handles status updates from other application components */
  function onStatusChange(event) {
    const { message: text, type } = event.detail;
    setStatus(text, type);
  }
  // INITIALISE
  const offStatusChange = events.on(EVENTS.STATUS_CHANGED, onStatusChange);
  const offStatusClear = events.on(EVENTS.STATUS_CLEAR, clearStatus);
  clearStatus();


  // CLEANUP
  /** Removes application status event subscriptions */
  function destroy() {
    offStatusChange();
    offStatusClear();
  }
  return { node: host, setStatus, clearStatus, destroy };
}
