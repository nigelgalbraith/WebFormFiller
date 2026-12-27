// IMPORTS
import { buildAppShell } from "./appShell.js";
import { createEventBus } from "./eventBus.js";
import { createPageLifecycle } from "./pageLifecycle.js";
import { createSharedState } from "./sharedState.js";
import { initThemeToggle } from "../themeToggle.js";
import { buildNavigationPane } from "../panes/navigationPane.js";
import { buildFooterPane } from "../panes/footerPane.js";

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
