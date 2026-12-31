// IMPORTS
import "./core/constants.js";
import { el, clearHost } from "./core/helpers.js";
import {
  isStorageUnlocked,
  recordStorageActivity
} from "./core/storageManager.js";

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


// ACTIVITY SETTINGS
const ACTIVITY = Object.freeze({
  INTERVAL_MS: 1000,
  EVENTS: Object.freeze([
    "pointerdown",
    "pointermove",
    "keydown",
    "input",
    "change",
    "wheel",
    "click"
  ])
});


// AUTOMATIC LOCKING
/** Tracks trusted interaction inside the visible extension page */
function monitorActivity(lifecycle) {
  if (lifecycle.isDestroyed()) return;
  let lastActivity = -Infinity;
  function reportError(error) {
    console.error("Automatic locking check failed", error);
  }
  function onActivity(event) {
    if (!event.isTrusted || document.hidden || lifecycle.isDestroyed()) return;
    const now = performance.now();
    if (now - lastActivity < ACTIVITY.INTERVAL_MS) return;
    lastActivity = now;
    recordStorageActivity().catch(reportError);
  }
  function checkExpiry() {
    if (document.hidden || lifecycle.isDestroyed()) return;
    isStorageUnlocked().catch(reportError);
  }
  for (const type of ACTIVITY.EVENTS) {
    document.addEventListener(type, onActivity, {
      capture: true,
      passive: true
    });
  }
  document.addEventListener("visibilitychange", checkExpiry);
  lifecycle.add(() => {
    for (const type of ACTIVITY.EVENTS) {
      document.removeEventListener(type, onActivity, true);
    }
    document.removeEventListener("visibilitychange", checkExpiry);
  });
  checkExpiry();
}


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
  const pageModule = await definition.load();
  const initialise = pageModule[definition.initialise];
  if (typeof initialise !== "function") {
    throw new Error(ERROR_MESSAGES.MISSING_PAGE_INITIALISER(definition.initialise));
  }
  const runtime = await initialise(page);
  monitorActivity(runtime.lifecycle);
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