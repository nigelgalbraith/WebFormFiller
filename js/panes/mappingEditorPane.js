// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const {
  BUILDER_ACTIONS,
  BUILDER_ERRORS,
  BUILDER_LABELS,
  BUILDER_SETTINGS,
  BUTTON_LABELS,
  CSS_CLASSES: CSS,
  FIELD_TYPES: TYPE,
  MAPPING_LABELS: LABEL,
  ERROR_MESSAGES,
  PARSING
} = globalThis.WebFormFillerConstants;


// VALUES
/** Reads non-empty lines from a multiline control */
function lines(input) {
  return input.value.split("\n").map(value => value.trim()).filter(Boolean);
}


/** Reads dropdown options while preserving detected website values */
function readOptions(input, known) {
  const options = new Map();
  for (const line of lines(input)) {
    const [first, ...rest] = line.split("=");
    const saved = known.get(line);
    const value = saved?.value ?? first.trim();
    const label = saved?.label ?? (rest.length ? rest.join("=").trim() : value);
    if (!value || !label || options.has(value)) {
      throw new Error(BUILDER_ERRORS.INVALID_OPTIONS);
    }
    options.set(value, { value, label });
  }
  if (!options.size) throw new Error(BUILDER_ERRORS.MISSING_OPTIONS);
  return Array.from(options.values());
}


/** Checks the relative CSV path and links columns to form fields */
function readLookup(field, inputs, ids, previousId) {
  const source = inputs.source.value.trim().replaceAll("\\", "/");
  if (!PARSING.CSV_FILE.test(source) || source.includes(":") ||
      source.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error(BUILDER_ERRORS.INVALID_SOURCE);
  }
  const search = inputs.search.value.split(",").map(item => item.trim()).filter(Boolean);
  const display = inputs.display.value.trim();
  const mappings = new Map();
  for (const line of lines(inputs.populate)) {
    const parts = line.split("=").map(item => item.trim());
    const column = parts[0];
    const id = parts[1] === previousId ? field.id : parts[1];
    if (!column || parts.length !== 2 || !ids.has(id) || mappings.has(column)) {
      throw new Error(BUILDER_ERRORS.INVALID_MAPPING(line));
    }
    mappings.set(column, id);
  }
  if (!search.length || !display || !mappings.size) {
    throw new Error(BUILDER_ERRORS.MISSING_LOOKUP);
  }
  Object.assign(field, {
    source,
    search_fields: search,
    display,
    populate: Object.fromEntries(mappings)
  });
}


// DESTINATIONS
/** Validates website selectors and prevents duplicate destinations */
function readTargets(inputs, others) {
  const targets = lines(inputs.targets);
  if (!targets.length) throw new Error(BUILDER_ERRORS.MISSING_SELECTOR);
  const used = new Set();
  if (inputs.included.checked) {
    for (const item of others) {
      if (item.included) {
        for (const target of item.targets) used.add(target.trim());
      }
    }
  }
  for (const target of targets) {
    try {
      document.querySelector(target);
    } catch {
      throw new Error(ERROR_MESSAGES.INVALID_CSS_SELECTOR(target));
    }
    if (used.has(target)) {
      throw new Error(BUILDER_ERRORS.DUPLICATE_SELECTOR(target));
    }
    used.add(target);
  }
  return targets;
}


// EDITOR
/** Opens the advanced field editor and resolves true when changes are saved */
export function showMappingEditor(form, row) {
  const original = row.field;
  const linked = form.rows.filter(item => item.field === original);
  const others = form.rows.filter(item => item !== row);
  const fields = new Set(form.rows.map(item => item.field));
  fields.delete(original);
  const dialog = el("dialog", CSS.PASSWORD_DIALOG + " mapping-editor");
  const grid = el("form", CSS.FORM_GRID);
  const status = el("div", CSS.PASSWORD_STATUS);
  const actions = el("div", CSS.PASSWORD_ACTIONS);
  const cancel = el("button", CSS.FORM_BUTTON, BUTTON_LABELS.CANCEL);
  const save = el("button", CSS.FORM_BUTTON, BUILDER_ACTIONS.SAVE_MAPPING);
  const inputs = {};
  const known = new Map();
  dialog.setAttribute("aria-label", LABEL.ACCESSIBLE_TITLE);
  renderHostTitle(grid, LABEL.ADVANCED);
  dialog.append(grid);
  status.setAttribute("role", "alert");
  cancel.type = "button";
  save.type = "submit";
  actions.append(cancel, save);
  const destinations = linked.map(item => item.websiteId || item.targets.join(", "));
  grid.append(el(
    "div",
    CSS.FIELD_DESCRIPTION,
    LABEL.SHARED_FIELD + " · " +
    BUILDER_LABELS.ID_COUNT(linked.length) + " · " +
    destinations.join(", ")
  ));


  // CONTROLS
  /** Creates a labelled editor control */
  function add(name, caption, value, kind = "text") {
    const wrapper = el("label", CSS.FORM_ROW);
    const multiline = kind === "textarea";
    const select = kind === "select";
    const input = el(
      multiline || select ? kind : "input",
      select ? CSS.FORM_SELECT : multiline ? CSS.FORM_TEXTAREA : CSS.FORM_INPUT
    );
    input.name = name;
    if (select && name === "type") {
      input.add(new Option(BUILDER_LABELS.CHOOSE_TYPE, ""));
      for (const type of BUILDER_SETTINGS.FIELD_TYPES) {
        input.add(new Option(type, type));
      }
    } else if (multiline) {
      input.rows = BUILDER_SETTINGS.TEXTAREA_ROWS;
    } else if (!select) {
      input.type = kind;
    }
    if (kind === "checkbox") {
      input.className = "";
      input.checked = value === true;
    } else {
      input.value = value ?? "";
    }
    wrapper.append(el("span", CSS.FORM_LABEL, caption), input);
    grid.append(wrapper);
    inputs[name] = input;
  }


  // DETECTED OPTIONS
  const options = original.options || row.options || [];
  for (const option of options) {
    const item = typeof option === "string" ?
      { value: option, label: option } : option;
    known.set(item.value + "=" + item.label, item);
  }


  // FIELD SETTINGS
  const initial = original.type === TYPE.CONSTANT ?
    original.value : original.default;
  add("formName", LABEL.FORM_NAME, form.name);
  add("label", LABEL.LABEL, original.label);
  add("id", LABEL.ID, original.id);
  add("type", LABEL.TYPE, original.type, "select");
  add("required", LABEL.REQUIRED, original.required, "checkbox");
  add("visible", LABEL.VISIBLE, original.visible !== false, "checkbox");
  add("checked", LABEL.CHECKED, String(initial) === "true", "checkbox");
  add("value", LABEL.VALUE, initial, "textarea");
  add("options", LABEL.OPTIONS, Array.from(known.keys()).join("\n"), "textarea");
  add("choice", LABEL.DEFAULT, "", "select");
  add("default", LABEL.DEFAULT, initial, "textarea");


  // LOOKUP SETTINGS
  add("source", LABEL.SOURCE, original.source);
  add("search", LABEL.SEARCH, original.search_fields?.join(", "));
  add("display", LABEL.DISPLAY, original.display);
  add(
    "populate",
    LABEL.POPULATE,
    Object.entries(original.populate || {}).map(pair => pair.join("=")).join("\n"),
    "textarea"
  );


  // WEBSITE MAPPING SETTINGS
  add("group", LABEL.GROUP, row.group);
  add("targets", LABEL.TARGETS, row.targets.join("\n"), "textarea");
  add("included", LABEL.INCLUDED, row.included, "checkbox");
  grid.append(status, actions);


  // OPTIONS
  /** Rebuilds the default dropdown after editing its available options */
  function refreshOptions(value) {
    const choice = inputs.choice;
    choice.replaceChildren(new Option(BUILDER_LABELS.NO_DEFAULT, ""));
    try {
      for (const option of readOptions(inputs.options, known)) {
        choice.add(new Option(option.label, option.value));
      }
    } catch (error) {
      status.textContent = error.message;
      if (value) choice.add(new Option(value, value));
      choice.value = value;
      return;
    }
    if (value && !Array.from(choice.options).some(option => option.value === value)) {
      choice.add(new Option(value, value));
      status.textContent = BUILDER_ERRORS.INVALID_DEFAULT;
    } else {
      status.textContent = "";
    }
    choice.value = value || "";
  }


  /** Shows only settings applicable to the selected field type */
  function updateType() {
    const type = inputs.type.value;
    const constant = type === TYPE.CONSTANT;
    const checkbox = type === TYPE.CHECKBOX;
    const dropdown = type === TYPE.DROPDOWN;
    inputs.required.parentElement.hidden = constant;
    inputs.checked.parentElement.hidden = !checkbox;
    inputs.default.parentElement.hidden = constant || checkbox || dropdown;
    inputs.value.parentElement.hidden = !constant;
    inputs.options.parentElement.hidden = !dropdown;
    inputs.choice.parentElement.hidden = !dropdown;
    for (const name of ["source", "search", "display", "populate"]) {
      inputs[name].parentElement.hidden = type !== TYPE.LOOKUP;
    }
  }


  // SAVE
  /** Validates all changes before updating the shared field and current destination */
  function commit() {
    const name = inputs.formName.value.trim();
    const id = inputs.id.value.trim();
    const label = inputs.label.value.trim();
    const type = inputs.type.value;
    if (!name || !label || !type || !id || /[{}=]/.test(id)) {
      throw new Error(BUILDER_ERRORS.INVALID_FIELD);
    }
    const ids = new Set(Array.from(fields, field => field.id));
    if (ids.has(id)) {
      throw new Error(BUILDER_ERRORS.DUPLICATE_ID);
    }
    ids.add(id);
    const targets = readTargets(inputs, others);
    const field = {
      id,
      label,
      type,
      required: type !== TYPE.CONSTANT && inputs.required.checked,
      visible: inputs.visible.checked
    };
    if (type === TYPE.CONSTANT) {
      field.value = inputs.value.value;
      if (!field.value.trim()) {
        throw new Error(BUILDER_ERRORS.MISSING_CONSTANT(label));
      }
      if (original.options) field.options = original.options;
    } else if (type === TYPE.CHECKBOX) {
      field.default = inputs.checked.checked;
    } else if (type === TYPE.DROPDOWN) {
      field.options = readOptions(inputs.options, known);
      const value = inputs.choice.value;
      if (value && !field.options.some(option => option.value === value)) {
        throw new Error(BUILDER_ERRORS.INVALID_DEFAULT);
      }
      if (value) field.default = value;
    } else if (inputs.default.value !== "") {
      field.default = inputs.default.value;
    }
    if (type === TYPE.DROPDOWN || type === TYPE.CONSTANT) {
      for (const item of linked) {
        if (!item.options?.length) continue;
        const allowed = new Set(item.options.map(option => option.value));
        const invalid = type === TYPE.CONSTANT ?
          !allowed.has(field.value) :
          field.options.some(option => !allowed.has(option.value));
        if (invalid) {
          throw new Error(BUILDER_ERRORS.INVALID_OPTION(item.websiteId || label));
        }
      }
    }
    if (type === TYPE.LOOKUP) {
      if (linked.length > 1) {
        throw new Error(BUILDER_ERRORS.INCOMPATIBLE_FIELD(label));
      }
      readLookup(field, inputs, ids, original.id);
    }
    const oldId = original.id;
    if (id !== oldId) {
      for (const other of fields) {
        for (const column of Object.keys(other.populate || {})) {
          if (other.populate[column] === oldId) {
            other.populate[column] = id;
          }
        }
      }
    }
    for (const key of Object.keys(original)) delete original[key];
    Object.assign(original, field);
    form.name = name;
    Object.assign(row, {
      targets,
      group: inputs.group.value.trim(),
      included: inputs.included.checked,
      needsReview: false
    });
  }


  // EVENTS
  let previous = original.type;
  inputs.type.onchange = () => {
    const type = inputs.type.value;
    const value = previous === TYPE.CONSTANT ? inputs.value.value :
      previous === TYPE.DROPDOWN ? inputs.choice.value :
      previous === TYPE.CHECKBOX ? String(inputs.checked.checked) :
      inputs.default.value;
    status.textContent = "";
    if (type === TYPE.DROPDOWN) {
      refreshOptions(value);
    } else if (type === TYPE.CONSTANT) {
      inputs.value.value = value;
    } else if (type === TYPE.CHECKBOX) {
      inputs.checked.checked = value === "true";
    } else {
      inputs.default.value = value;
    }
    previous = type;
    updateType();
  };
  inputs.options.oninput = () => refreshOptions(inputs.choice.value);
  inputs.choice.onchange = () => {
    status.textContent = "";
  };
  if (original.type === TYPE.DROPDOWN) refreshOptions(initial);
  updateType();
  cancel.onclick = () => dialog.close();
  grid.onsubmit = event => {
    event.preventDefault();
    try {
      commit();
      dialog.close("saved");
    } catch (error) {
      status.textContent = error.message;
    }
  };


  // RESULT
  return new Promise(resolve => {
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "saved");
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}