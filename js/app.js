// IMPORTS
import "./core/constants.js";
import { el, clearHost } from "./core/helpers.js";
import { isBuilderPage } from "./panes/navigationPane.js";

// CONSTANTS
const {
  APPLICATION,
  COMBINED_CLASSES,
  CSS_CLASSES,
  ERROR_MESSAGES,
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


// INITIALISE
/** Loads only the requested page and defaults to Form Filler */
async function initApp() {
  try {
    showApplicationMessage(STATUS_MESSAGES.APPLICATION_LOADING, COMBINED_CLASSES.STARTUP_LOADING);
    if (isBuilderPage()) {
      const { initConfigBuilderPage } = await import("./pages/configBuilderPage.js");
      await initConfigBuilderPage();
    } else {
      const { initFormPage } = await import("./pages/formPage.js");
      await initFormPage();
    }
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