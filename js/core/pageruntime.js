// IMPORTS
import { buildAppShell } from "./appshell.js";
import { createEventBus } from "./eventbus.js";
import { createPageLifecycle } from "./pagelifecycle.js";
import { createSharedState } from "./sharedstate.js";
import { initThemeToggle } from "../themetoggle.js";
import { buildNavigationPane } from "../panes/navigationpane.js";
import { buildFooterPane } from "../panes/footerpane.js";

// BUILD
/** Creates the application runtime with shell, events, lifecycle and shared state */
export function createPageRuntime({ pageTitle, initialState = [] }) {
  const lifecycle = createPageLifecycle();
  const shell = buildAppShell({ pageTitle });
  const events = createEventBus();
  const state = createSharedState(events, initialState);
  const navigationPane = buildNavigationPane({}, {
    events,
    state,
    lifecycle
  });
  shell.header.appendChild(navigationPane.node);
  lifecycle.add(navigationPane.destroy);
  const footerPane = buildFooterPane();
  shell.appRoot.appendChild(footerPane.node);
  lifecycle.add(footerPane.destroy);
  const cleanupTheme = initThemeToggle(document);
  lifecycle.add(cleanupTheme);
  const onPageHide = function () {
    lifecycle.destroy();
  };
  window.addEventListener("pagehide", onPageHide);
  lifecycle.add(() => window.removeEventListener("pagehide", onPageHide));
  lifecycle.add(() => events.clear());
  lifecycle.add(() => state.clear());
  return { shell, events, lifecycle, state };
}