// IMPORTS
import { el } from "../core/helpers.js";
import {
  hasWebsiteConfig,
  getWebsiteConfig
} from "../core/configmanager.js";

// CONSTANTS
const DIALOG_CLASS = "configuration-dialog";
const HEADER_CLASS = "configuration-dialog-header";
const CONTENT_CLASS = "configuration-dialog-content";
const JSON_CLASS = "configuration-json";
const BUTTON_CLASS = "navigation-button";
const TITLE_ID = "config-viewer-title";

const PAGE_TITLE = "View Configuration";
const CLOSE_LABEL = "Close";
const JSON_INDENT = 4;

// PAGE
/** Builds the read-only JSON configuration viewer */
export function buildConfigViewerPage() {
  const dialog = el("dialog", DIALOG_CLASS);
  const header = el("div", HEADER_CLASS);
  const heading = el("h2", "", PAGE_TITLE);
  const content = el("div", CONTENT_CLASS);
  const json = el("pre", JSON_CLASS);
  const closeButton = el("button", BUTTON_CLASS, CLOSE_LABEL);
  heading.id = TITLE_ID;
  closeButton.type = "button";
  dialog.setAttribute("aria-labelledby", TITLE_ID);
  header.append(heading, closeButton);
  content.appendChild(json);
  dialog.append(header, content);

  // RENDER
  /** Displays the active configuration as formatted JSON */
  function render() {
    json.textContent = JSON.stringify(
      getWebsiteConfig(),
      null,
      JSON_INDENT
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