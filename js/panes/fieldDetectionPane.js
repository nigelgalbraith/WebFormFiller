// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";
import { canShareFieldTypes, shareField, separateField } from "../core/configBuilder.js";

// CONSTANTS
const {
  BUILDER_ACTIONS: ACTION,
  BUILDER_LABELS: LABEL,
  BUILDER_MESSAGES: MESSAGE,
  BUILDER_SETTINGS: SETTINGS,
  CSS_CLASSES: CSS,
  FIELD_TYPES: TYPE
} = globalThis.WebFormFillerConstants;


// CONTROLS
/** Creates a button that cannot submit the surrounding form */
function button(label) {
  const node = el("button", CSS.FORM_BUTTON, label);
  node.type = "button";
  return node;
}


/** Creates an accessible checkbox with a change handler */
function checkbox(label, checked, change) {
  const input = el("input");
  input.type = TYPE.CHECKBOX;
  input.checked = checked;
  input.setAttribute("aria-label", label);
  input.onchange = () => change(input.checked);
  return input;
}


/** Adds a dropdown option using plain text */
function addOption(select, value, label) {
  const option = el("option", "", label);
  option.value = value;
  select.append(option);
}


/** Creates the field detection table */
function createTable(name) {
  const table = el("table", CSS.OVERVIEW_TABLE + " detection-table");
  table.setAttribute("aria-label", name);
  const header = el("tr");
  for (const label of LABEL.DETECTION_COLUMNS) {
    const cell = el("th", "", label);
    cell.scope = "col";
    header.append(cell);
  }
  table.createTHead().append(header);
  return table;
}


// HIERARCHY
/** Organises detected fields by tab, nested tab and website form */
function createTree(drafts) {
  const root = {
    tabs: new Map(),
    forms: new Map(),
    count: 0
  };
  for (const form of drafts) {
    for (const row of form.rows) {
      let branch = root;
      for (const tab of row.tabPath) {
        if (!branch.tabs.has(tab.id)) {
          branch.tabs.set(tab.id, {
            name: tab.name,
            tabs: new Map(),
            forms: new Map(),
            count: 0
          });
        }
        branch = branch.tabs.get(tab.id);
        branch.count++;
      }
      const key = row.standalone ? "" :
        JSON.stringify([row.formId, row.formIndex]);
      if (!branch.forms.has(key)) {
        branch.forms.set(key, {
          name: row.standalone ? LABEL.OUTSIDE_FORMS : row.formName || form.name,
          rows: []
        });
      }
      branch.forms.get(key).rows.push({ form, row });
    }
  }
  return root;
}


// PANE
/** Displays detected website controls and manages editable field mappings */
export function buildFieldDetectionPane(settings = {}, api) {
  const host = el("section", CSS.PANE + " field-detection-pane");
  const actions = el("div", CSS.WORKFLOW_ACTIONS);
  const select = button(ACTION.SELECT_RECOMMENDED);
  const clear = button(ACTION.DESELECT_ALL);
  const expand = button(ACTION.EXPAND_ALL);
  const collapse = button(ACTION.COLLAPSE_ALL);
  const status = el("div", CSS.FIELD_DESCRIPTION);
  const error = el("div", CSS.FIELD_ERROR);
  const content = el("div", "detection-tree");
  const controls = new Map();
  const panes = new Map();
  const originals = new WeakMap();
  let drafts = [];
  host.hidden = true;
  status.setAttribute("role", "status");
  error.setAttribute("role", "alert");
  renderHostTitle(host, settings.title || LABEL.DETECTED_FIELDS);
  actions.append(select, clear, expand, collapse);
  host.append(actions, status, error, content);


  // SELECTION
  /** Updates the selection count and action button states */
  function updateSelection() {
    let included = 0;
    let recommended = 0;
    for (const [row, input] of controls) {
      input.checked = row.included;
      if (row.included) included++;
      if (!row.included && !row.needsReview) recommended++;
    }
    status.textContent = MESSAGE.SELECTED_IDS(included, controls.size);
    select.disabled = recommended === 0;
    clear.disabled = included === 0;
  }


  /** Notifies the builder page when the draft changes */
  function changed() {
    error.textContent = "";
    updateSelection();
    api.onChange();
  }


  /** Selects recommended fields or clears all selections */
  function selectFields(recommended) {
    for (const row of controls.keys()) {
      if (!recommended || !row.needsReview) row.included = recommended;
    }
    changed();
  }


  /** Refreshes linked controls and restores keyboard focus */
  function redraw(row, column) {
    refresh();
    const input = controls.get(row);
    input?.closest("tr")?.cells[column]?.firstElementChild?.focus();
    api.onChange();
  }


  // SHARED FIELDS
  /** Creates the Form Filler field selection dropdown */
  function fieldPicker(form, row, description) {
    const picker = el("select", CSS.FORM_SELECT);
    picker.setAttribute("aria-label", LABEL.FIELD_FOR(description));
    const choices = new Map();
    for (const item of form.rows) {
      const field = item.field;
      if (choices.has(field.id)) continue;
      if (field !== row.field && !canShareFieldTypes(row.field.type, field.type)) continue;
      choices.set(field.id, item);
      addOption(picker, field.id, field.label + " (" + field.id + ")");
    }
    const shared = form.rows.some(item =>
      item !== row && item.field === row.field
    );
    if (shared) addOption(picker, "", ACTION.NEW_FIELD);
    picker.value = row.field.id;
    picker.disabled = !row.field.type ||
      row.field.type === TYPE.LOOKUP ||
      row.field.type === TYPE.CONSTANT ||
      picker.options.length < 2;
    picker.onchange = () => {
      try {
        if (picker.value === "") {
          separateField(form, row);
        } else {
          shareField(form, row, choices.get(picker.value));
        }
      } catch (reason) {
        picker.value = row.field.id;
        error.textContent = reason.message;
        return;
      }
      redraw(row, 3);
    };
    return picker;
  }


  // DEFAULTS
  /** Creates the appropriate default value control for each field type */
  function defaultControl(row, description) {
    const field = row.field;
    const fixed = field.type === TYPE.CONSTANT;
    const type = fixed ? originals.get(field)?.type || TYPE.TEXT : field.type;
    const key = fixed ? "value" : "default";
    const label = LABEL.DEFAULT_FOR(description);
    if (type === TYPE.CHECKBOX) {
      return checkbox(label, String(field[key]) === "true", checked => {
        field[key] = fixed ? String(checked) : checked;
        redraw(row, 4);
      });
    }
    const dropdown = type === TYPE.DROPDOWN;
    const multiline = type === TYPE.TEXTAREA;
    const input = dropdown ? el("select", CSS.FORM_SELECT) :
      multiline ? el("textarea", CSS.FORM_TEXTAREA) :
      el("input", CSS.FORM_INPUT);
    input.setAttribute("aria-label", label);
    if (dropdown) {
      const options = field.options || row.options;
      addOption(input, "", options.length ? LABEL.NO_DEFAULT : LABEL.EDIT_OPTIONS);
      for (const option of options) {
        addOption(input, option.value, option.label);
      }
      input.disabled = !options.length;
    } else {
      if (multiline) input.rows = SETTINGS.TEXTAREA_ROWS;
      else input.type = type === TYPE.LOOKUP ? TYPE.TEXT : type || TYPE.TEXT;
      if (type === TYPE.NUMBER) input.step = "any";
      input.placeholder = LABEL.NO_DEFAULT;
      input.disabled = !type || type === TYPE.LOOKUP;
    }
    input.value = field[key] ?? "";
    input.oninput = () => {
      if (input.value === "") delete field[key];
      else field[key] = input.value;
      for (const [other, control] of controls) {
        if (other !== row && other.field === field) {
          control.closest("tr").cells[4].firstElementChild.value = input.value;
        }
      }
      changed();
    };
    return input;
  }


  // CONSTANTS
  /** Converts between editable and fixed values while retaining original settings */
  function toggleConstant(row, fixed) {
    const field = row.field;
    if (fixed) {
      originals.set(field, {
        type: field.type,
        required: field.required
      });
      field.type = TYPE.CONSTANT;
      field.value = String(field.default ?? "");
      delete field.default;
      field.required = false;
    } else {
      const original = originals.get(field);
      field.type = original?.type || TYPE.TEXT;
      field.required = original?.required ?? false;
      if (field.type === TYPE.CHECKBOX) {
        field.default = String(field.value) === "true";
      } else if (field.value !== "") {
        field.default = field.value;
      }
      delete field.value;
      originals.delete(field);
    }
    redraw(row, 6);
  }


  // ROWS
  /** Creates one editable website field mapping row */
  function createRow(form, row) {
    const item = el("tr");
    const field = row.field;
    const description = row.websiteId || row.targets.join(", ");
    const include = checkbox(LABEL.INCLUDE_FIELD(description), row.included, checked => {
      row.included = checked;
      changed();
    });
    const name = el("th", "", description);
    name.scope = "row";
    name.title = row.targets.join("\n");
    if (row.needsReview) {
      name.append(el("div", CSS.FIELD_DESCRIPTION, LABEL.NEEDS_REVIEW));
    }
    const required = checkbox(LABEL.REQUIRED_FOR(description), field.required, checked => {
      field.required = checked;
      redraw(row, 5);
    });
    required.disabled = field.type === TYPE.CONSTANT || !field.type;
    const fixed = checkbox(
      LABEL.CONSTANT_FOR(description),
      field.type === TYPE.CONSTANT,
      checked => toggleConstant(row, checked)
    );
    fixed.disabled = !field.type || field.type === TYPE.LOOKUP;
    const visible = checkbox(LABEL.VISIBLE_FOR(description), field.visible !== false, checked => {
      field.visible = checked;
      redraw(row, 7);
    });
    const edit = button(ACTION.EDIT);
    edit.setAttribute("aria-label", LABEL.EDIT_FIELD(description));
        edit.onclick = () => {
      if (field.type && field.type !== TYPE.CONSTANT && field.type !== TYPE.LOOKUP) {
        originals.set(field, {
          type: field.type,
          required: field.required
        });
      }
      return api.onEdit(form, row);
    };
    controls.set(row, include);
    item.insertCell().append(include);
    item.append(name);
    item.insertCell().textContent = row.websiteType || field.type || LABEL.CHOOSE_TYPE;
    item.insertCell().append(fieldPicker(form, row, description));
    item.insertCell().append(defaultControl(row, description));
    item.insertCell().append(required);
    item.insertCell().append(fixed);
    item.insertCell().append(visible);
    item.insertCell().append(edit);
    return item;
  }


  // COLLAPSIBLE PANES
  /** Rebuilds the detection hierarchy while preserving expanded states */
  function refresh() {
    const previous = new Map();
    for (const [key, pane] of panes) previous.set(key, pane.open);
    controls.clear();
    panes.clear();
    content.replaceChildren();
    error.textContent = "";
    function section(parent, path, kind, name, count) {
      const key = JSON.stringify([kind, ...path]);
      const pane = el("details", "detection-" + SETTINGS.GROUP_TYPES[kind]);
      const summary = el("summary");
      if (kind !== "STANDALONE") {
        summary.append(el("strong", "", LABEL[kind] + " "));
      }
      summary.append(
        el("span", "", name),
        el("small", "", " · " + LABEL.ID_COUNT(count))
      );
      pane.open = previous.get(key) ?? SETTINGS.EXPANDED[kind];
      pane.append(summary);
      parent.append(pane);
      panes.set(key, pane);
      return pane;
    }
    function render(parent, branch, path) {
      for (const [key, group] of branch.forms) {
        const kind = key ? "FORM" : "STANDALONE";
        const pane = section(
          parent,
          [...path, key],
          kind,
          group.name,
          group.rows.length
        );
        const table = createTable(group.name);
        const body = table.createTBody();
        for (const { form, row } of group.rows) {
          body.append(createRow(form, row));
        }
        pane.append(table);
      }
      for (const [id, tab] of branch.tabs) {
        const next = [...path, id];
        const pane = section(parent, next, "TAB", tab.name, tab.count);
        render(pane, tab, next);
      }
    }
    render(content, createTree(drafts), []);
    host.hidden = controls.size === 0;
    updateSelection();
  }


  // DRAFTS
  /** Displays newly detected fields and resets previous pane states */
  function setDrafts(forms) {
    drafts = forms;
    panes.clear();
    refresh();
  }


  // CLEANUP
  /** Releases draft references and action handlers */
  function destroy() {
    select.onclick = null;
    clear.onclick = null;
    expand.onclick = null;
    collapse.onclick = null;
    setDrafts([]);
  }


  // EVENTS
  select.onclick = () => selectFields(true);
  clear.onclick = () => selectFields(false);
  expand.onclick = () => {
    for (const pane of panes.values()) pane.open = true;
  };
  collapse.onclick = () => {
    for (const pane of panes.values()) pane.open = false;
  };


  // RESULT
  return { node: host, setDrafts, refresh, destroy };
}