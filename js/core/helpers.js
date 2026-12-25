// STATE
/** Provides a shared no-op pane destroy contract */
export const NOOP_PANE = Object.freeze({ destroy() {} });


// FILE OPERATIONS
/** Fetches JSON without using a cached response */
export async function fetchJSON(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load JSON: ${url} (${res.status})`);
  return res.json();
}


/** Fetches plain text without using a cached response */
export async function fetchText(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load text: ${url} (${res.status})`);
  return res.text();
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


/** Applies a list of CSS classes to a host element */
export function addHostClasses(host, classes) {
  (classes || []).forEach((name) => {
    if (name) host.classList.add(name);
  });
  return host;
}


/** Renders a message into a host element */
export function renderHostMessage(host, message, className, replace = true, tag = "div") {
  if (replace) clearHost(host);
  const box = el(tag, className, message);
  host.appendChild(box);
  return box;
}


/** Renders a host title element */
export function renderHostTitle(host, title, className = "pane-title") {
  const heading = el("h2", className, title);
  host.appendChild(heading);
  return heading;
}


// STRING OPERATIONS
/** Converts a value to display title case */
export function titleCase(value) {
  return String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, function (match) {
      return match.toUpperCase();
    })
    .trim();
}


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