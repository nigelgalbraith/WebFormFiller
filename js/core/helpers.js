// STATE
/** Provides a shared no-op pane destroy contract */
export const NOOP_PANE = Object.freeze({ destroy() {} });


// BROWSER COMMUNICATION
/** Sends a message to the browser extension and validates its response */
export async function sendBackgroundMessage(message, action) {
  const extension = globalThis.browser || globalThis.chrome;
  if (action !== undefined && !extension?.runtime?.sendMessage) {
    throw new Error("Browser extension is unavailable.");
  }
  const response = await extension.runtime.sendMessage(message);
  if (!response) {
    throw new Error(action === undefined
      ? "No response received from the extension."
      : `No response received for action: ${action}`);
  }
  if (!response.success) {
    throw new Error(response.error || (action === undefined
      ? "Extension operation failed."
      : `Action failed: ${action}`));
  }
  return response;
}


// DOM OPERATIONS
/** Creates a DOM element with optional class and text */
export function el(tag, cls = "", text = "") {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null && text !== "") node.textContent = String(text);
  return node;
}


/** Clears a host element and returns it */
export function clearHost(host) {
  host.replaceChildren();
  return host;
}


/** Renders a host title element */
export function renderHostTitle(host, title, className = "pane-title") {
  const heading = el("h2", className, title);
  host.appendChild(heading);
  return heading;
}


// STRING OPERATIONS
/** Checks whether a value is a non-empty string */
export function isValidString(value) {
  return typeof value === "string" && value.trim().length > 0;
}


/** Checks whether a value is empty while preserving zero and false */
export function isEmptyValue(value) {
  return value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "");
}