// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";
import { hasWebsiteConfig } from "../core/configManager.js";

// CONSTANTS
const {
  BUILDER_ACTIONS,
  BUILDER_SETTINGS,
  COMBINED_CLASSES,
  CSS_CLASSES,
  EVENTS,
  NAVIGATION_TEXT,
  THEME
} = globalThis.WebFormFillerConstants;


// NAVIGATION
/** Identifies the builder page for both navigation and application startup */
export function isBuilderPage() {
  return new URLSearchParams(window.location.search).get(BUILDER_SETTINGS.PAGE_PARAM) === BUILDER_SETTINGS.PAGE_NAME;
}


/** Switches pages without changing unrelated URL parameters */
function switchPage() {
  const url = new URL(window.location.href);
  if (isBuilderPage()) {
    url.searchParams.delete(BUILDER_SETTINGS.PAGE_PARAM);
  } else {
    url.searchParams.set(BUILDER_SETTINGS.PAGE_PARAM, BUILDER_SETTINGS.PAGE_NAME);
  }
  window.location.assign(url.href);
}


// BUILD
/** Creates a navigation button */
function createNavigationButton(label) {
  const button = el("button", CSS_CLASSES.NAVIGATION_BUTTON, label);
  button.type = "button";
  return button;
}


/** Creates the theme toggle button */
function createThemeToggle() {
  const button = el("button", COMBINED_CLASSES.THEME_BUTTON);
  const icon = el("span", CSS_CLASSES.THEME_ICON, THEME.DARK_ICON);
  const text = el("span", CSS_CLASSES.THEME_TEXT, THEME.LABEL);
  button.type = "button";
  button.setAttribute("aria-label", THEME.TOGGLE_LABEL);
  button.setAttribute("aria-pressed", "false");
  button.title = THEME.TOGGLE_LABEL;
  icon.setAttribute("aria-hidden", "true");
  button.append(icon, text);
  return button;
}


// PANE
/** Builds the navigation controls for the current page */
export function buildNavigationPane(settings = {}, api) {
  const { events } = api;
  const host = el("nav", CSS_CLASSES.NAVIGATION_PANE);
  const builder = isBuilderPage();
  const cleanups = [];
  host.setAttribute("aria-label", NAVIGATION_TEXT.APPLICATION_NAVIGATION);


  /** Adds a button and registers its cleanup */
  function addButton(label, action) {
    const button = createNavigationButton(label);
    button.addEventListener("click", action);
    cleanups.push(() => button.removeEventListener("click", action));
    host.append(button);
    return button;
  }


  // FORM FILLER
  if (!builder) {
    const view = addButton(NAVIGATION_TEXT.VIEW_CONFIG, () => {
      if (hasWebsiteConfig()) events.emit(EVENTS.VIEW_CONFIG);
    });
    const overview = addButton(NAVIGATION_TEXT.CONFIG_OVERVIEW, () => {
      if (hasWebsiteConfig()) events.emit(EVENTS.CONFIG_OVERVIEW);
    });


    /** Updates navigation availability for the active configuration */
    function updateControls() {
      const configured = hasWebsiteConfig();
      view.disabled = !configured;
      overview.disabled = !configured;
    }
    cleanups.push(events.on(EVENTS.CONFIGURATION_CHANGED, updateControls));
    cleanups.push(events.on(EVENTS.FORM_CHANGED, updateControls));
    updateControls();
  }


  // SHARED CONTROLS
  addButton(builder ? BUILDER_ACTIONS.FORM_FILLER : BUILDER_ACTIONS.CONFIG_BUILDER, switchPage);
  addButton(NAVIGATION_TEXT.CONFIG_HELP, () => events.emit(EVENTS.CONFIG_HELP));
  host.append(createThemeToggle());


  // CLEANUP
  /** Removes navigation listeners and subscriptions */
  function destroy() {
    for (const cleanup of cleanups.splice(0)) cleanup();
  }


  return { node: host, destroy };
}
