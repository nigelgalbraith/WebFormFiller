// IMPORTS
import "./constants.js";
import { el } from "./helpers.js";

// CONSTANTS
const {
  APPLICATION,
  CSS_CLASSES,
  DOM_IDS,
  ERROR_MESSAGES
} = globalThis.WebFormFillerConstants;


// BUILD
/** Builds the application shell and mounts it into the app root */
export function buildAppShell({ pageTitle }) {
  const appRoot = el("div", CSS_CLASSES.APP);
  const header = el("header", CSS_CLASSES.APP_HEADER);
  const heading = el("h1", "", pageTitle || document.title);
  heading.id = DOM_IDS.PAGE_TITLE;
  document.title = heading.textContent;
  header.appendChild(heading);
  const main = el("main", CSS_CLASSES.APP_MAIN);
  main.id = DOM_IDS.APP_MAIN;
  appRoot.appendChild(header);
  appRoot.appendChild(main);
  const root = document.getElementById(APPLICATION.ROOT_ID);
  if (!root) throw new Error(ERROR_MESSAGES.MISSING_APP_ROOT);
  root.replaceChildren(appRoot);
  return { appRoot, header, main, contentHost: main };
}
