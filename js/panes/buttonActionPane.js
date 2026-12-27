// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const {
  CONFIRMATION_MESSAGES,
  CSS_CLASSES,
  OVERVIEW_TEXT
} = globalThis.WebFormFillerConstants;


// BUILD
/** Formats additional workflow step settings */
function formatStepSettings(step) {
  const settings = Object.entries(step)
    .filter(([key]) => key !== "action")
    .map(([key, value]) => {
      const formatted = typeof value === "string"
        ? value
        : JSON.stringify(value);
      return `${key}: ${formatted}`;
    });
  return settings.join("\n") || OVERVIEW_TEXT.EMPTY_SETTINGS;
}


/** Creates a table containing a button's workflow steps */
function createActionTable(steps) {
  const table = el("table", CSS_CLASSES.OVERVIEW_TABLE);
  const head = el("thead");
  const body = el("tbody");
  const headerRow = el("tr");
  for (const heading of OVERVIEW_TEXT.BUTTON_ACTION_COLUMN_HEADINGS) {
    const cell = el("th", "", heading);
    cell.scope = "col";
    headerRow.appendChild(cell);
  }
  head.appendChild(headerRow);
  for (const [index, step] of steps.entries()) {
    const row = el("tr");
    const numberCell = el("td", "", index + 1);
    const actionCell = el("td", "", step.action);
    const settingsCell = el("td", "", formatStepSettings(step));
    row.append(numberCell, actionCell, settingsCell);
    body.appendChild(row);
  }
  table.append(head, body);
  return table;
}


// PANE
/** Builds a read-only overview of configured workflow buttons */
export function buildButtonActionPane(settings = {}) {
  const host = el("section", CSS_CLASSES.BUTTON_ACTION_PANE);
  const forms = settings.forms || [];
  renderHostTitle(host, OVERVIEW_TEXT.BUTTON_ACTION_PANE_TITLE);
  for (const form of forms) {
    if (forms.length > 1) {
      host.appendChild(
        el("h3", CSS_CLASSES.OVERVIEW_FORM_TITLE, form.name)
      );
    }
    if (!form.buttons?.length) {
      host.appendChild(el("p", "", OVERVIEW_TEXT.EMPTY_BUTTON_ACTION_MESSAGE));
      continue;
    }
    for (const button of form.buttons) {
      host.appendChild(
        el("h4", CSS_CLASSES.OVERVIEW_FIELD_TITLE, button.label)
      );
      if (button.description) {
        host.appendChild(el("p", "", button.description));
      }
      if (button.confirm) {
        host.appendChild(el("p", "",
          button.confirm_message || CONFIRMATION_MESSAGES.CONFIRMATION_REQUIRED
        ));
      }
      host.appendChild(createActionTable(button.steps || []));
    }
  }
  if (!forms.length) {
    host.appendChild(el("p", "", OVERVIEW_TEXT.EMPTY_BUTTON_ACTION_MESSAGE));
  }


  // CLEANUP
  /** Removes the pane */
  function destroy() {
    host.remove();
  }
  return { node: host, destroy };
}
