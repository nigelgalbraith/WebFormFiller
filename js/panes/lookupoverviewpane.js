// IMPORTS
import { el, renderHostTitle } from "../core/helpers.js";
import { getLookupSettings } from "../core/configmanager.js";

// CONSTANTS
const PANE_CLASS = "pane pane-host--lookup-overview";
const TABLE_CLASS = "overview-table";
const FORM_TITLE_CLASS = "overview-form-title";
const FIELD_TITLE_CLASS = "overview-field-title";

const PANE_TITLE = "CSV Lookups";
const LOOKUP_TYPE = "lookup";
const EMPTY_MESSAGE = "No CSV lookups configured.";

// BUILD
/** Converts a boolean setting into readable text */
function formatBoolean(value) {
  return value ? "Yes" : "No";
}


/** Retrieves configured lookup fields from a form */
function getLookupFields(form) {
  return form.sections.flatMap(
    (section) => section.fields.filter(
      (field) => field.type === LOOKUP_TYPE
    )
  );
}


/** Creates a table containing the effective lookup settings */
function createLookupTable(field) {
  const settings = getLookupSettings(field);
  const mappings = Object.entries(settings.populate || {})
    .map(([source, target]) => `${source} → ${target}`);
  const rows = [
    ["Field ID", settings.id],
    ["Source File", settings.source],
    ["Search Fields", (settings.search_fields || []).join(", ")],
    ["Display Format", settings.display],
    ["Populate Fields", mappings.join("\n")],
    ["Minimum Characters", settings.minimum_characters],
    ["Maximum Results", settings.maximum_results],
    ["Case Sensitive", formatBoolean(settings.case_sensitive)],
    ["Allow Free Text", formatBoolean(settings.allow_free_text !== false)],
    ["Auto Select", formatBoolean(settings.auto_select)],
    ["Ignore Leading Number", formatBoolean(settings.ignore_leading_number)],
    ["Preserve Leading Number", formatBoolean(settings.preserve_leading_number)]
  ];
  const table = el("table", TABLE_CLASS);
  const body = el("tbody");
  for (const [label, value] of rows) {
    const row = el("tr");
    const labelCell = el("th", "", label);
    const valueCell = el("td", "", value);
    labelCell.scope = "row";
    row.append(labelCell, valueCell);
    body.appendChild(row);
  }
  table.appendChild(body);
  return table;
}


// PANE
/** Builds a read-only overview of configured CSV lookups */
export function buildLookupOverviewPane(settings = {}) {
  const host = el("section", PANE_CLASS);
  const forms = settings.forms || [];
  renderHostTitle(host, PANE_TITLE);
  for (const form of forms) {
    const fields = getLookupFields(form);
    if (forms.length > 1) {
      host.appendChild(
        el("h3", FORM_TITLE_CLASS, form.name)
      );
    }
    if (!fields.length) {
      host.appendChild(el("p", "", EMPTY_MESSAGE));
      continue;
    }
    for (const field of fields) {
      host.appendChild(
        el("h4", FIELD_TITLE_CLASS, field.label || field.id)
      );
      host.appendChild(createLookupTable(field));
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