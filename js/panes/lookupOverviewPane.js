// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";
import { getLookupSettings } from "../core/configManager.js";

// CONSTANTS
const {
  CSS_CLASSES,
  FIELD_TYPES,
  LOOKUP_LABELS,
  OVERVIEW_TEXT
} = globalThis.WebFormFillerConstants;


// BUILD
/** Converts a boolean setting into readable text */
function formatBoolean(value) {
  return value ? OVERVIEW_TEXT.YES : OVERVIEW_TEXT.NO;
}


/** Retrieves configured lookup fields from a form */
function getLookupFields(form) {
  return form.sections.flatMap(
    (section) => section.fields.filter(
      (field) => field.type === FIELD_TYPES.LOOKUP
    )
  );
}


/** Creates a table containing the effective lookup settings */
function createLookupTable(field) {
  const settings = getLookupSettings(field);
  const mappings = Object.entries(settings.populate || {})
    .map(([source, target]) => `${source} → ${target}`);
  const rows = [
    [LOOKUP_LABELS.FIELD_ID, settings.id],
    [LOOKUP_LABELS.SOURCE_FILE, settings.source],
    [LOOKUP_LABELS.SEARCH_FIELDS, (settings.search_fields || []).join(", ")],
    [LOOKUP_LABELS.DISPLAY_FORMAT, settings.display],
    [LOOKUP_LABELS.POPULATE_FIELDS, mappings.join("\n")],
    [LOOKUP_LABELS.MINIMUM_CHARACTERS, settings.minimum_characters],
    [LOOKUP_LABELS.MAXIMUM_RESULTS, settings.maximum_results],
    [LOOKUP_LABELS.CASE_SENSITIVE, formatBoolean(settings.case_sensitive)],
    [LOOKUP_LABELS.ALLOW_FREE_TEXT, formatBoolean(settings.allow_free_text !== false)],
    [LOOKUP_LABELS.AUTO_SELECT, formatBoolean(settings.auto_select)],
    [LOOKUP_LABELS.IGNORE_LEADING_NUMBER, formatBoolean(settings.ignore_leading_number)],
    [LOOKUP_LABELS.PRESERVE_LEADING_NUMBER, formatBoolean(settings.preserve_leading_number)]
  ];
  const table = el("table", CSS_CLASSES.OVERVIEW_TABLE);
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
  const host = el("section", CSS_CLASSES.LOOKUP_OVERVIEW_PANE);
  const forms = settings.forms || [];
  renderHostTitle(host, OVERVIEW_TEXT.LOOKUP_OVERVIEW_PANE_TITLE);
  for (const form of forms) {
    const fields = getLookupFields(form);
    if (forms.length > 1) {
      host.appendChild(
        el("h3", CSS_CLASSES.OVERVIEW_FORM_TITLE, form.name)
      );
    }
    if (!fields.length) {
      host.appendChild(el("p", "", OVERVIEW_TEXT.EMPTY_LOOKUP_MESSAGE));
      continue;
    }
    for (const field of fields) {
      host.appendChild(
        el("h4", CSS_CLASSES.OVERVIEW_FIELD_TITLE, field.label || field.id)
      );
      host.appendChild(createLookupTable(field));
    }
  }
  if (!forms.length) {
    host.appendChild(el("p", "", OVERVIEW_TEXT.EMPTY_LOOKUP_MESSAGE));
  }


  // CLEANUP
  /** Removes the pane */
  function destroy() {
    host.remove();
  }
  return { node: host, destroy };
}
