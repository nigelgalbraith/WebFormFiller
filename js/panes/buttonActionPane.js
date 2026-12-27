// IMPORTS
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const PANE_CLASS = "pane pane-host--button-action";
const TABLE_CLASS = "overview-table";
const FORM_TITLE_CLASS = "overview-form-title";
const BUTTON_TITLE_CLASS = "overview-field-title";

const PANE_TITLE = "Button Actions";
const COLUMN_HEADINGS = [
  "Step",
  "Action",
  "Settings"
];
const EMPTY_MESSAGE = "No workflow buttons configured.";
const DEFAULT_SETTINGS = "—";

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
  return settings.join("\n") || DEFAULT_SETTINGS;
}


/** Creates a table containing a button's workflow steps */
function createActionTable(steps) {
  const table = el("table", TABLE_CLASS);
  const head = el("thead");
  const body = el("tbody");
  const headerRow = el("tr");
  for (const heading of COLUMN_HEADINGS) {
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
  const host = el("section", PANE_CLASS);
  const forms = settings.forms || [];
  renderHostTitle(host, PANE_TITLE);
  for (const form of forms) {
    if (forms.length > 1) {
      host.appendChild(
        el("h3", FORM_TITLE_CLASS, form.name)
      );
    }
    if (!form.buttons?.length) {
      host.appendChild(el("p", "", EMPTY_MESSAGE));
      continue;
    }
    for (const button of form.buttons) {
      host.appendChild(
        el("h4", BUTTON_TITLE_CLASS, button.label)
      );
      if (button.description) {
        host.appendChild(el("p", "", button.description));
      }
      if (button.confirm) {
        host.appendChild(el("p", "",
          button.confirm_message || "Confirmation required."
        ));
      }
      host.appendChild(createActionTable(button.steps || []));
    }
  }
  if (!forms.length) {
    host.appendChild(el("p", "", EMPTY_MESSAGE));
  }


  // CLEANUP
  /** Removes the pane */
  function destroy() {
    host.remove();
  }


  return { node: host, destroy };
}