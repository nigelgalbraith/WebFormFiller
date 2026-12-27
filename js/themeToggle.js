// IMPORTS
import "./core/constants.js";

// CONSTANTS
const { STORAGE, THEME } = globalThis.WebFormFillerConstants;


// BUILD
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


/** Initializes the theme toggle control */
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
