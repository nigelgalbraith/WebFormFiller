// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const {
  BUILDER_ACTIONS,
  BUILDER_LABELS,
  BUILDER_MESSAGES,
  CSS_CLASSES,
  FIELD_TYPES
} = globalThis.WebFormFillerConstants;


// BUILD
/** Creates a button that cannot submit the surrounding form */
function actionButton(label) {
  const button = el("button", CSS_CLASSES.FORM_BUTTON, label);
  button.type = "button";
  return button;
}


/** Builds a labelled table for one website form */
function createTable(name) {
  const table = el("table", CSS_CLASSES.OVERVIEW_TABLE);
  const caption = el("caption", CSS_CLASSES.OVERVIEW_FORM_TITLE, name);
  const header = el("tr");
  for (const label of BUILDER_LABELS.COLUMNS) {
    const cell = el("th", "", label);
    cell.scope = "col";
    header.append(cell);
  }
  table.append(caption);
  table.createTHead().append(header);
  return table;
}


// PANE
/** Displays detected fields and updates the shared configuration drafts */
export function buildFieldDetectionPane(settings = {}, api) {
  const host = el("section", CSS_CLASSES.PANE);
  const actions = el("div", CSS_CLASSES.WORKFLOW_ACTIONS);
  const select = actionButton(BUILDER_ACTIONS.SELECT_RECOMMENDED);
  const clear = actionButton(BUILDER_ACTIONS.DESELECT_ALL);
  const status = el("div", CSS_CLASSES.FIELD_DESCRIPTION);
  const content = el("div");
  const controls = new Map();
  let drafts = [];
  host.hidden = true;
  status.setAttribute("role", "status");
  renderHostTitle(host, settings.title || BUILDER_LABELS.DETECTED_FIELDS);
  actions.append(select, clear);
  host.append(actions, status, content);


  // SELECTION
  /** Updates the selection count without rebuilding the table */
  function updateSelection() {
    let included = 0;
    let recommended = 0;
    for (const [row, input] of controls) {
      input.checked = row.included;
      if (row.included) included++;
      if (!row.included && !row.needsReview) recommended++;
    }
    status.textContent = BUILDER_MESSAGES.SELECTED(included, controls.size);
    select.disabled = recommended === 0;
    clear.disabled = included === 0;
  }


  /** Keeps manually selected review fields when adding recommended fields */
  function selectFields(recommended) {
    for (const row of controls.keys()) {
      if (!recommended || !row.needsReview) row.included = recommended;
    }
    updateSelection();
    api.onChange();
  }


  // FIELDS
  /** Builds one editable mapping row using plain text for website data */
  function createRow(form, row) {
    const item = el("tr");
    const input = el("input");
    const edit = actionButton(BUILDER_ACTIONS.EDIT);
    const name = el("th", "", row.field.label);
    const description = row.field.label + " (" + row.field.id + ")";
    name.scope = "row";
    input.type = FIELD_TYPES.CHECKBOX;
    input.setAttribute("aria-label", BUILDER_LABELS.INCLUDE_FIELD(description));
    edit.setAttribute("aria-label", BUILDER_LABELS.EDIT_FIELD(description));
    if (row.needsReview) {
      name.append(el("div", CSS_CLASSES.FIELD_DESCRIPTION, BUILDER_LABELS.NEEDS_REVIEW));
    }
    input.onchange = () => {
      row.included = input.checked;
      updateSelection();
      api.onChange();
    };
    edit.onclick = () => api.onEdit(form, row);
    controls.set(row, input);
    item.insertCell().append(input);
    item.append(name);
    item.insertCell().textContent = row.field.type || row.websiteType || BUILDER_LABELS.CHOOSE_TYPE;
    item.insertCell().append(el("code", "", row.targets.join("\n")));
    item.insertCell().append(edit);
    return item;
  }


  /** Redraws the tables after a mapping has been edited */
  function refresh() {
    controls.clear();
    content.replaceChildren();
    for (const form of drafts) {
      if (!form.rows.length) continue;
      const table = createTable(form.name);
      const body = table.createTBody();
      for (const row of form.rows) body.append(createRow(form, row));
      content.append(table);
    }
    host.hidden = controls.size === 0;
    updateSelection();
  }


  /** Displays the drafts supplied by the builder page */
  function setDrafts(forms) {
    drafts = forms;
    refresh();
  }


  // CLEANUP
  /** Releases the draft references and button handlers */
  function destroy() {
    select.onclick = null;
    clear.onclick = null;
    setDrafts([]);
  }


  select.onclick = () => selectFields(true);
  clear.onclick = () => selectFields(false);
  return { node: host, setDrafts, refresh, destroy };
}
