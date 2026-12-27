// IMPORTS
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const PANE_CLASS = "pane pane-host--field-mapping";
const TABLE_CLASS = "overview-table";
const FORM_TITLE_CLASS = "overview-form-title";

const PANE_TITLE = "Field Mappings";
const GROUP_HEADING = "Group";
const DEFAULT_GROUP_LABEL = "Ungrouped";
const COLUMN_HEADINGS = [
  "Source Value",
  "Destination Selector"
];
const EMPTY_MESSAGE = "No field mappings configured.";

// BUILD
/** Creates a table containing the configured field mappings */
function createMappingTable(mappings) {
  const table = el("table", TABLE_CLASS);
  const head = el("thead");
  const body = el("tbody");
  const headerRow = el("tr");
  const hasGroups = mappings.some((mapping) => mapping.group);
  const headings = hasGroups
    ? [GROUP_HEADING, ...COLUMN_HEADINGS]
    : COLUMN_HEADINGS;
  for (const heading of headings) {
    const cell = el("th", "", heading);
    cell.scope = "col";
    headerRow.appendChild(cell);
  }
  head.appendChild(headerRow);
  for (const mapping of mappings) {
    for (const target of mapping.targets) {
      const row = el("tr");
      const sourceCell = el("td", "", mapping.value);
      const targetCell = el("td");
      if (hasGroups) {
        row.appendChild(
          el("td", "", mapping.group || DEFAULT_GROUP_LABEL)
        );
      }
      targetCell.appendChild(el("code", "", target));
      row.append(sourceCell, targetCell);
      body.appendChild(row);
    }
  }
  table.append(head, body);
  return table;
}


// PANE
/** Builds a read-only overview of the configured field mappings */
export function buildFieldMappingPane(settings = {}) {
  const host = el("section", PANE_CLASS);
  const forms = settings.forms || [];
  renderHostTitle(host, PANE_TITLE);
  for (const form of forms) {
    if (forms.length > 1) {
      host.appendChild(
        el("h3", FORM_TITLE_CLASS, form.name)
      );
    }
    if (!form.mappings?.length) {
      host.appendChild(el("p", "", EMPTY_MESSAGE));
      continue;
    }
    host.appendChild(createMappingTable(form.mappings));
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