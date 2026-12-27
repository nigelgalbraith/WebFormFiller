// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const { CSS_CLASSES, OVERVIEW_TEXT } = globalThis.WebFormFillerConstants;


// BUILD
/** Creates a table containing the configured field mappings */
function createMappingTable(mappings) {
  const table = el("table", CSS_CLASSES.OVERVIEW_TABLE);
  const head = el("thead");
  const body = el("tbody");
  const headerRow = el("tr");
  const hasGroups = mappings.some((mapping) => mapping.group);
  const headings = hasGroups
    ? [OVERVIEW_TEXT.GROUP_HEADING, ...OVERVIEW_TEXT.FIELD_MAPPING_COLUMN_HEADINGS]
    : OVERVIEW_TEXT.FIELD_MAPPING_COLUMN_HEADINGS;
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
          el("td", "", mapping.group || OVERVIEW_TEXT.DEFAULT_GROUP)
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
  const host = el("section", CSS_CLASSES.FIELD_MAPPING_PANE);
  const forms = settings.forms || [];
  renderHostTitle(host, OVERVIEW_TEXT.FIELD_MAPPING_PANE_TITLE);
  for (const form of forms) {
    if (forms.length > 1) {
      host.appendChild(
        el("h3", CSS_CLASSES.OVERVIEW_FORM_TITLE, form.name)
      );
    }
    if (!form.mappings?.length) {
      host.appendChild(el("p", "", OVERVIEW_TEXT.EMPTY_FIELD_MAPPING_MESSAGE));
      continue;
    }
    host.appendChild(createMappingTable(form.mappings));
  }
  if (!forms.length) {
    host.appendChild(el("p", "", OVERVIEW_TEXT.EMPTY_FIELD_MAPPING_MESSAGE));
  }


  // CLEANUP
  /** Removes the pane */
  function destroy() {
    host.remove();
  }
  return { node: host, destroy };
}
