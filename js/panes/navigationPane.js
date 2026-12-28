// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";
import { hasWebsiteConfig } from "../core/configManager.js";
import { createThemeToggle } from "../core/themeToggle.js";

// CONSTANTS
const {
  APPLICATION,
  BROWSER_SETTINGS,
  CSS_CLASSES,
  EVENTS,
  HELP_LABELS,
  NAVIGATION_ITEMS,
  NAVIGATION_MENU,
  NAVIGATION_PAGES,
  NAVIGATION_TEXT,
  PAGE_REGISTRY
} = globalThis.WebFormFillerConstants;


// NAVIGATION
/** Uses the same default page as the application router */
function currentPage() {
  const page = new URLSearchParams(window.location.search).get(APPLICATION.PAGE_PARAM);
  return page !== null && Object.hasOwn(PAGE_REGISTRY, page)
    ? page
    : NAVIGATION_PAGES.FORM;
}


/** Opens a registered page in the current tab or a new tab */
function switchPage(page, newTab = false) {
  if (!Object.hasOwn(PAGE_REGISTRY, page)) return;
  const url = newTab
    ? new URL(browser.runtime.getURL(BROWSER_SETTINGS.APPLICATION_PAGE))
    : new URL(window.location.href);
  if (page === NAVIGATION_PAGES.FORM) {
    url.searchParams.delete(APPLICATION.PAGE_PARAM);
  } else {
    url.searchParams.set(APPLICATION.PAGE_PARAM, page);
  }
  url.hash = "";
  if (newTab) {
    window.open(url.href, "_blank", "noopener,noreferrer");
  } else {
    window.location.assign(url.href);
  }
}


// PANE
/** Builds the navigation shared by desktop and mobile layouts */
export function buildNavigationPane(settings = {}, api) {
  const { events } = api;
  const page = currentPage();
  const guide = page === NAVIGATION_PAGES.USER_GUIDE || page === NAVIGATION_PAGES.CONFIG_GUIDE;
  const host = el("nav", CSS_CLASSES.NAVIGATION_PANE);
  const toggle = el("button", NAVIGATION_MENU.TOGGLE_CLASS, NAVIGATION_MENU.LABEL);
  const menu = el("div", NAVIGATION_MENU.CLASS);
  const mobile = window.matchMedia(NAVIGATION_MENU.MOBILE_QUERY);
  const items = new Map();
  const controller = new AbortController();
  const { signal } = controller;
  const cleanups = [];
  host.setAttribute("aria-label", guide ? HELP_LABELS.NAVIGATION : NAVIGATION_TEXT.APPLICATION_NAVIGATION);
  menu.id = NAVIGATION_MENU.ID;
  toggle.type = "button";
  toggle.setAttribute("aria-controls", menu.id);
  host.append(toggle, menu);


  // BUTTONS
  for (const item of NAVIGATION_ITEMS) {
    if (!item.pages.includes(page)) continue;
    const button = el("button", CSS_CLASSES.NAVIGATION_BUTTON, item.label);
    button.type = "button";
    if (item.target === page) button.setAttribute("aria-current", "page");
    items.set(button, item);
    menu.append(button);
  }
  menu.append(createThemeToggle());


  /** Updates current-page and configuration-dependent buttons */
  function updateControls() {
    const configured = hasWebsiteConfig();
    for (const [button, item] of items) {
      button.disabled = item.target === page || (item.requiresConfig === true && !configured);
    }
  }


  // MOBILE MENU
  /** Keeps desktop navigation visible and synchronises the menu button */
  function setExpanded(expanded) {
    toggle.hidden = !mobile.matches;
    menu.hidden = mobile.matches && !expanded;
    toggle.setAttribute("aria-expanded", String(!menu.hidden));
    toggle.setAttribute("aria-label", menu.hidden ? NAVIGATION_MENU.OPEN_LABEL : NAVIGATION_MENU.CLOSE_LABEL);
  }


  /** Resets the menu when crossing the mobile breakpoint */
  function updateLayout() {
    const active = document.activeElement;
    setExpanded(false);
    if (menu.hidden && menu.contains(active)) toggle.focus();
    if (toggle.hidden && active === toggle) menu.querySelector("button:enabled")?.focus();
  }


  /** Closes the mobile menu and optionally restores keyboard focus */
  function closeMenu(restoreFocus = false) {
    if (!mobile.matches || menu.hidden) return;
    setExpanded(false);
    if (restoreFocus) toggle.focus();
  }


  // EVENTS
  /** Dispatches a configured event or opens a registered page */
  function onMenuClick(event) {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const item = items.get(button);
    closeMenu(true);
    if (!item || (item.requiresConfig && !hasWebsiteConfig())) return;
    if (item.event) {
      events.emit(item.event);
    } else if (item.target !== undefined) {
      switchPage(item.target, item.newTab === true);
    }
  }


  /** Closes the menu when clicking or moving focus outside navigation */
  function onOutside(event) {
    if (!host.contains(event.target)) closeMenu();
  }


  /** Returns focus to the menu button when Escape is pressed */
  function onKeyDown(event) {
    if (event.key !== "Escape" || !mobile.matches || menu.hidden) return;
    event.preventDefault();
    closeMenu(true);
  }


  // INITIALISE
  toggle.addEventListener("click", () => setExpanded(menu.hidden), { signal });
  menu.addEventListener("click", onMenuClick, { signal });
  host.addEventListener("keydown", onKeyDown, { signal });
  document.addEventListener("click", onOutside, { signal });
  document.addEventListener("focusin", onOutside, { signal });
  mobile.addEventListener("change", updateLayout, { signal });
  cleanups.push(events.on(EVENTS.CONFIGURATION_CHANGED, updateControls));
  cleanups.push(events.on(EVENTS.FORM_CHANGED, updateControls));
  updateControls();
  updateLayout();


  // CLEANUP
  /** Removes DOM listeners and event subscriptions */
  function destroy() {
    controller.abort();
    for (const cleanup of cleanups.splice(0)) cleanup();
    items.clear();
  }


  return { node: host, destroy };
}