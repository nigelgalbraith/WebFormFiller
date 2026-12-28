// IMPORTS
import "./core/constants.js";
import { el, clearHost } from "./core/helpers.js";

// CONSTANTS
const {
  APPLICATION,
  COMBINED_CLASSES,
  CSS_CLASSES,
  ERROR_MESSAGES,
  NAVIGATION_PAGES,
  PAGE_REGISTRY,
  STATUS_MESSAGES
} = globalThis.WebFormFillerConstants;


// BUILD
/** Displays a temporary application message during initialisation */
function showApplicationMessage(message, className) {
  const root = document.getElementById(APPLICATION.ROOT_ID);
  if (!root) throw new Error(ERROR_MESSAGES.MISSING_APPLICATION_ROOT);
  clearHost(root);
  const container = el("div", CSS_CLASSES.APP);
  const pane = el("section", CSS_CLASSES.PANE);
  const status = el("div", className, message);
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  pane.appendChild(status);
  container.appendChild(pane);
  root.appendChild(container);
}


// NAVIGATION
/** Resolves the requested page and defaults to Form Filler */
function getRequestedPage() {
  const params = new URLSearchParams(window.location.search);
  const page = params.get(APPLICATION.PAGE_PARAM);
  if (page !== null && Object.hasOwn(PAGE_REGISTRY, page)) {
    return page;
  }
  return NAVIGATION_PAGES.FORM;
}


/** Loads and initialises a registered application page */
async function loadPage(page) {
  const definition = PAGE_REGISTRY[page];
  const pageModule = await import(definition.module);
  const initialise = pageModule[definition.initialise];
  if (typeof initialise !== "function") {
    throw new Error(ERROR_MESSAGES.MISSING_PAGE_INITIALISER(definition.initialise));
  }
  await initialise(page);
}


// INITIALISE
/** Initialises the requested application page */
async function initApp() {
  try {
    showApplicationMessage(
      STATUS_MESSAGES.APPLICATION_LOADING,
      COMBINED_CLASSES.STARTUP_LOADING
    );
    await loadPage(getRequestedPage());
  } catch (error) {
    showApplicationMessage(
      STATUS_MESSAGES.APPLICATION_FAILURE(error.message),
      COMBINED_CLASSES.STARTUP_ERROR
    );
  }
}


// EVENTS
/** Reinitialises the application when restored from browser history */
window.addEventListener("pageshow", function (event) {
  if (event.persisted) initApp();
});


// START
initApp();