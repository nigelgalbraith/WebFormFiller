// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";
import {
  hasWebsiteConfig,
  getWebsiteConfig
} from "../core/configManager.js";

// CONSTANTS
const {
  BUTTON_LABELS,
  CSS_CLASSES,
  DIALOG_SETTINGS,
  DOM_IDS,
  NAVIGATION_TEXT
} = globalThis.WebFormFillerConstants;


// PAGE
/** Builds the read-only JSON configuration viewer */
export function buildConfigViewerPage() {
  const dialog = el("dialog", CSS_CLASSES.CONFIG_DIALOG);
  const header = el("div", CSS_CLASSES.CONFIG_DIALOG_HEADER);
  const heading = el("h2", "", NAVIGATION_TEXT.CONFIG_VIEWER_TITLE);
  const content = el("div", CSS_CLASSES.CONFIG_DIALOG_CONTENT);
  const json = el("pre", CSS_CLASSES.CONFIG_JSON);
  const closeButton = el("button", CSS_CLASSES.NAVIGATION_BUTTON, BUTTON_LABELS.CLOSE);
  heading.id = DOM_IDS.CONFIG_VIEWER_TITLE;
  closeButton.type = "button";
  dialog.setAttribute("aria-labelledby", DOM_IDS.CONFIG_VIEWER_TITLE);
  header.append(heading, closeButton);
  content.appendChild(json);
  dialog.append(header, content);


  // RENDER
  /** Displays the active configuration as formatted JSON */
  function render() {
    json.textContent = JSON.stringify(
      getWebsiteConfig(),
      null,
      DIALOG_SETTINGS.JSON_INDENT
    );
  }


  // NAVIGATION
  /** Opens the configuration viewer */
  function open() {
    if (!hasWebsiteConfig() || dialog.open) return;
    render();
    dialog.showModal();
  }


  /** Closes the configuration viewer */
  function close() {
    if (dialog.open) {
      dialog.close();
    }
    json.textContent = "";
  }
  // EVENTS
  closeButton.addEventListener("click", close);


  // CLEANUP
  /** Releases viewer resources and removes the dialog */
  function destroy() {
    closeButton.removeEventListener("click", close);
    close();
    dialog.remove();
  }
  return { node: dialog, open, close, destroy };
}
