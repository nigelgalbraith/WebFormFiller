// IMPORTS
import "../core/constants.js";
import { el } from "../core/helpers.js";
import { hasWebsiteConfig, getForms } from "../core/configManager.js";
import { buildFieldMappingPane } from "../panes/fieldMappingPane.js";
import { buildLookupOverviewPane } from "../panes/lookupOverviewPane.js";
import { buildButtonActionPane } from "../panes/buttonActionPane.js";

// CONSTANTS
const {
  BUTTON_LABELS,
  CSS_CLASSES,
  DOM_IDS,
  NAVIGATION_TEXT
} = globalThis.WebFormFillerConstants;


// PAGE
/** Builds the configuration overview page */
export function buildConfigOverviewPage() {
  const dialog = el("dialog", CSS_CLASSES.CONFIG_DIALOG);
  const header = el("div", CSS_CLASSES.CONFIG_DIALOG_HEADER);
  const heading = el("h2", "", NAVIGATION_TEXT.CONFIG_OVERVIEW_TITLE);
  const content = el("div", CSS_CLASSES.CONFIG_DIALOG_CONTENT);
  const closeButton = el("button", CSS_CLASSES.NAVIGATION_BUTTON, BUTTON_LABELS.CLOSE);
  const panes = [];
  heading.id = DOM_IDS.CONFIG_OVERVIEW_TITLE;
  closeButton.type = "button";
  dialog.setAttribute("aria-labelledby", DOM_IDS.CONFIG_OVERVIEW_TITLE);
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
