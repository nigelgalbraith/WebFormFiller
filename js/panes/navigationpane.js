// IMPORTS
import { el } from "../core/helpers.js";
import { hasWebsiteConfig } from "../core/configmanager.js";

// CONSTANTS
const PANE_CLASS = "navigation-pane";
const BUTTON_CLASS = "navigation-button";
const THEME_BUTTON_CLASS = "navigation-button theme-toggle";
const THEME_ICON_CLASS = "theme-toggle-icon";
const THEME_TEXT_CLASS = "theme-toggle-text";

const VIEW_CONFIG_LABEL = "View Config";
const CONFIG_OVERVIEW_LABEL = "Config Overview";
const CONFIG_HELP_LABEL = "Config Help";
const THEME_LABEL = "Theme";

const VIEW_CONFIG_EVENT = "navigation:view-config";
const CONFIG_OVERVIEW_EVENT = "navigation:config-overview";
const CONFIG_HELP_EVENT = "navigation:config-help";

// BUILD
/** Creates a navigation button */
function createNavigationButton(label) {
  const button = el("button", BUTTON_CLASS, label);
  button.type = "button";
  return button;
}


/** Creates the theme toggle button */
function createThemeToggle() {
  const button = el("button", THEME_BUTTON_CLASS);
  const icon = el("span", THEME_ICON_CLASS, "☾");
  const text = el("span", THEME_TEXT_CLASS, THEME_LABEL);
  button.type = "button";
  button.setAttribute("aria-label", "Toggle light/dark mode");
  button.setAttribute("aria-pressed", "false");
  button.title = "Toggle light/dark mode";
  icon.setAttribute("aria-hidden", "true");
  button.append(icon, text);
  return button;
}


// PANE
/** Builds the application navigation pane */
export function buildNavigationPane(settings = {}, api) {
  const { events } = api;
  const host = el("nav", PANE_CLASS);
  const viewConfigButton = createNavigationButton(VIEW_CONFIG_LABEL);
  const overviewButton = createNavigationButton(CONFIG_OVERVIEW_LABEL);
  const helpButton = createNavigationButton(CONFIG_HELP_LABEL);
  const themeButton = createThemeToggle();
  host.setAttribute("aria-label", "Application navigation");
  host.append(
    viewConfigButton,
    overviewButton,
    helpButton,
    themeButton
  );

  // CONTROLS
  /** Updates configuration-dependent navigation controls */
  function updateControls() {
    const configured = hasWebsiteConfig();
    viewConfigButton.disabled = !configured;
    overviewButton.disabled = !configured;
  }


  // EVENTS
  /** Requests the configuration viewer */
  function onViewConfigClick() {
    if (!hasWebsiteConfig()) return;
    events.emit(VIEW_CONFIG_EVENT);
  }


  /** Requests the configuration overview */
  function onOverviewClick() {
    if (!hasWebsiteConfig()) return;
    events.emit(CONFIG_OVERVIEW_EVENT);
  }


  /** Requests configuration help */
  function onHelpClick() {
    events.emit(CONFIG_HELP_EVENT);
  }


  // INITIALISE
  viewConfigButton.addEventListener("click", onViewConfigClick);
  overviewButton.addEventListener("click", onOverviewClick);
  helpButton.addEventListener("click", onHelpClick);

  const offConfiguration = events.on(
    "configuration:changed",
    updateControls
  );

  const offForm = events.on(
    "form:changed",
    updateControls
  );

  updateControls();


  // CLEANUP
  /** Removes navigation listeners and subscriptions */
  function destroy() {
    viewConfigButton.removeEventListener("click", onViewConfigClick);
    overviewButton.removeEventListener("click", onOverviewClick);
    helpButton.removeEventListener("click", onHelpClick);
    offConfiguration();
    offForm();
  }


  return { node: host, destroy };
}