// IMPORTS
import { initFormPage } from "./pages/formPage.js";
import { el, clearHost } from "./core/helpers.js";

// STATE
const APP_ROOT_ID = "app";
const APP_CLASS = "app";
const PANE_CLASS = "pane";
const ERROR_CLASS = "status-message error";
const LOADING_CLASS = "status-message info";

// BUILD
/** Displays a temporary application message during initialisation */
function showApplicationMessage(message, className) {
  const root = document.getElementById(APP_ROOT_ID);
  if (!root) throw new Error("Missing application root.");
  clearHost(root);
  const container = el("div", APP_CLASS);
  const pane = el("section", PANE_CLASS);
  const status = el("div", className, message);
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  pane.appendChild(status);
  container.appendChild(pane);
  root.appendChild(container);
}


// INITIALISE
/** Initialises the application and handles startup errors */
async function initApp() {
  try {
    showApplicationMessage("Loading application...", LOADING_CLASS);
    await initFormPage();
  } catch (error) {
    showApplicationMessage(
      `Application initialisation failed: ${error.message}`,
      ERROR_CLASS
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