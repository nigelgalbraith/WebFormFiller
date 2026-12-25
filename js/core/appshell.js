// IMPORTS
import { el } from "./helpers.js";

// STATE
const APP_CLASS = "app";
const HEADER_CLASS = "header-centered";
const MAIN_CLASS = "split";
const MAIN_ID = "root";
const PAGE_TITLE_ID = "pageTitle";
const THEME_TOGGLE_WRAPPER_CLASS = "theme-toggle-wrapper";
const THEME_TOGGLE_CLASS = "theme-toggle";
const THEME_TOGGLE_ICON_CLASS = "theme-toggle-icon";
const THEME_TOGGLE_TEXT_CLASS = "theme-toggle-text";

// BUILD
/** Creates the shell theme toggle button */
function createThemeToggle() {
  const wrapper = el("div", THEME_TOGGLE_WRAPPER_CLASS);
  const button = el("button", THEME_TOGGLE_CLASS);
  button.type = "button";
  button.setAttribute("aria-label", "Toggle light/dark mode");
  button.setAttribute("aria-pressed", "false");
  button.title = "Toggle light/dark mode";
  const icon = el("span", THEME_TOGGLE_ICON_CLASS, "☾");
  icon.setAttribute("aria-hidden", "true");
  const text = el("span", THEME_TOGGLE_TEXT_CLASS, "Theme");
  button.appendChild(icon);
  button.appendChild(text);
  wrapper.appendChild(button);
  return wrapper;
}


/** Builds the application shell and mounts it into the app root */
export function buildAppShell({ pageTitle }) {
  const appRoot = el("div", APP_CLASS);
  const header = el("header", HEADER_CLASS);
  const heading = el("h1", "", pageTitle || document.title);
  heading.id = PAGE_TITLE_ID;
  document.title = heading.textContent;
  const themeHost = createThemeToggle();
  header.appendChild(heading);
  header.appendChild(themeHost);
  const main = el("main", MAIN_CLASS);
  main.id = MAIN_ID;
  appRoot.appendChild(header);
  appRoot.appendChild(main);
  const root = document.getElementById("app");
  if (!root) throw new Error("Missing #app root");
  root.replaceChildren(appRoot);
  return { appRoot, header, main, themeHost, contentHost: main };
}