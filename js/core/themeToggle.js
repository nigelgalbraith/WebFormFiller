// IMPORTS
import "./constants.js";
import { el } from "./helpers.js";

// CONSTANTS
const { COMBINED_CLASSES, CSS_CLASSES, STORAGE, THEME } = globalThis.WebFormFillerConstants;


// BUILD
/** Creates the theme toggle button */
export function createThemeToggle() {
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


/** Applies a theme to the current document */
function applyTheme(theme, rootDoc) {
  const doc = rootDoc || document;
  const html = doc.documentElement;
  html.dataset.theme = theme;
  localStorage.setItem(STORAGE.THEME_KEY, theme);
  const btn = doc.querySelector(THEME.TOGGLE_SELECTOR);
  if (!btn) return;
  const isLight = theme === THEME.LIGHT;
  btn.setAttribute("aria-pressed", String(isLight));
  const icon = btn.querySelector(THEME.ICON_SELECTOR);
  if (icon) icon.textContent = isLight ? THEME.LIGHT_ICON : THEME.DARK_ICON;
}


/** Initialises the theme toggle control */
export function initThemeToggle(rootDoc) {
  const doc = rootDoc || document;
  const saved = localStorage.getItem(STORAGE.THEME_KEY);
  const systemPrefersLight = window.matchMedia && window.matchMedia(THEME.SYSTEM_LIGHT_THEME_QUERY).matches;
  const initial = saved || (systemPrefersLight ? THEME.LIGHT : THEME.DARK);
  applyTheme(initial, doc);
  const btn = doc.querySelector(THEME.TOGGLE_SELECTOR);
  if (!btn) return function noop() {};
  const onClick = function () {
    const current = doc.documentElement.dataset.theme || THEME.DARK;
    applyTheme(current === THEME.LIGHT ? THEME.DARK : THEME.LIGHT, doc);
  };
  btn.addEventListener("click", onClick);
  return function cleanup() {
    btn.removeEventListener("click", onClick);
  };
}