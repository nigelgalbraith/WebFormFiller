// IMPORTS
import { el } from "../core/helpers.js";
import { hasWebsiteConfig, getForms } from "../core/configmanager.js";
import { buildFieldMappingPane } from "../panes/fieldmappingpane.js";
import { buildLookupOverviewPane } from "../panes/lookupoverviewpane.js";
import { buildButtonActionPane } from "../panes/buttonactionpane.js";

// CONSTANTS
const DIALOG_CLASS = "configuration-dialog";
const HEADER_CLASS = "configuration-dialog-header";
const CONTENT_CLASS = "configuration-dialog-content";
const BUTTON_CLASS = "navigation-button";
const TITLE_ID = "config-overview-title";

const PAGE_TITLE = "Config Overview";
const CLOSE_LABEL = "Close";

// PAGE
/** Builds the configuration overview page */
export function buildConfigOverviewPage() {
  const dialog = el("dialog", DIALOG_CLASS);
  const header = el("div", HEADER_CLASS);
  const heading = el("h2", "", PAGE_TITLE);
  const content = el("div", CONTENT_CLASS);
  const closeButton = el("button", BUTTON_CLASS, CLOSE_LABEL);
  const panes = [];
  heading.id = TITLE_ID;
  closeButton.type = "button";
  dialog.setAttribute("aria-labelledby", TITLE_ID);
  header.append(heading, closeButton);
  dialog.append(header, content);

  // CLEANUP
  /** Removes existing configuration overview panes */
  function clearPanes() {
    for (const pane of panes) {
      pane.destroy();
    }
    panes.length = 0;
    content.replaceChildren();
  }


  // RENDER
  /** Builds all overview panes from the active configuration */
  function render() {
    clearPanes();
    const settings = {
      forms: getForms()
    };
    panes.push(
      buildFieldMappingPane(settings),
      buildLookupOverviewPane(settings),
      buildButtonActionPane(settings)
    );
    for (const pane of panes) {
      content.appendChild(pane.node);
    }
  }


  // NAVIGATION
  /** Opens the configuration overview */
  function open() {
    if (!hasWebsiteConfig() || dialog.open) return;
    render();
    dialog.showModal();
  }


  /** Closes the configuration overview */
  function close() {
    if (dialog.open) {
      dialog.close();
    }
    clearPanes();
  }


  // EVENTS
  closeButton.addEventListener("click", close);


  // CLEANUP
  /** Releases overview resources and removes the dialog */
  function destroy() {
    closeButton.removeEventListener("click", close);
    close();
    dialog.remove();
  }


  return { node: dialog, open, close, destroy };
}