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
  MAPPING_LABELS,
  PARSING
} = globalThis.WebFormFillerConstants;


// VALUES
/** Reads non-empty lines from a multiline control */
function lines(input) {
  return input.value.split("\n").map(value => value.trim()).filter(Boolean);
}


/** Reads one value or value=label per line */
function readOptions(input) {
  const options = new Map();
  for (const line of lines(input)) {
    const [first, ...rest] = line.split("=");
    const value = first.trim();
    const label = rest.length ? rest.join("=").trim() : value;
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


// EDITOR
/** Opens a mapping editor and resolves true only when changes are saved */
export function showMappingEditor(form, row) {
  const dialog = el("dialog", CSS.PASSWORD_DIALOG);
  const grid = el("form", CSS.FORM_GRID);
  const status = el("div", CSS.PASSWORD_STATUS);
  const actions = el("div", CSS.PASSWORD_ACTIONS);
  const cancel = el("button", CSS.FORM_BUTTON, BUTTON_LABELS.CANCEL);
  const save = el("button", CSS.FORM_BUTTON, BUILDER_ACTIONS.SAVE_MAPPING);
  const original = row.field;
  const others = form.rows.filter(item => item !== row);
  const inputs = {};
  dialog.setAttribute("aria-label", MAPPING_LABELS.ACCESSIBLE_TITLE);
  renderHostTitle(grid, MAPPING_LABELS.TITLE);
  dialog.append(grid);
  status.setAttribute("role", "alert");
  cancel.type = "button";
  save.type = "submit";
  actions.append(cancel, save);


  // CONTROLS
  /** Creates a labelled editor control */
  function add(name, caption, value, kind = "text") {
    const wrapper = el("label", CSS.FORM_ROW);
    const multiline = kind === "textarea";
    const select = kind === "select";
    const input = el(multiline || select ? kind : "input",
      select ? CSS.FORM_SELECT : multiline ? CSS.FORM_TEXTAREA : CSS.FORM_INPUT);
    if (select) {
      input.add(new Option(BUILDER_LABELS.CHOOSE_TYPE, ""));
      for (const type of BUILDER_SETTINGS.FIELD_TYPES) input.add(new Option(type, type));
    } else if (multiline) {
      input.rows = BUILDER_SETTINGS.TEXTAREA_ROWS;
    } else {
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


  add("formName", MAPPING_LABELS.FORM_NAME, form.name);
  add("label", MAPPING_LABELS.LABEL, original.label);
  add("id", MAPPING_LABELS.ID, original.id);
  add("type", MAPPING_LABELS.TYPE, original.type, "select");
  add("required", MAPPING_LABELS.REQUIRED, original.required, "checkbox");
  add("checked", MAPPING_LABELS.CHECKED, original.default, "checkbox");
  add("value", MAPPING_LABELS.VALUE, original.value);
  add("hidden", MAPPING_LABELS.HIDDEN, original.visible === false, "checkbox");
  add("options", MAPPING_LABELS.OPTIONS,
    original.options?.map(o => typeof o === "object" ? o.value + "=" + o.label : o).join("\n"), "textarea");
  add("default", MAPPING_LABELS.DEFAULT,
    original.type === TYPE.CHECKBOX ? "" : original.default, "textarea");
  add("source", MAPPING_LABELS.SOURCE, original.source);
  add("search", MAPPING_LABELS.SEARCH, original.search_fields?.join(", "));
  add("display", MAPPING_LABELS.DISPLAY, original.display);
  add("populate", MAPPING_LABELS.POPULATE,
    Object.entries(original.populate || {}).map(pair => pair.join("=")).join("\n"), "textarea");
  add("group", MAPPING_LABELS.GROUP, row.group);
  add("targets", MAPPING_LABELS.TARGETS, row.targets.join("\n"), "textarea");
  add("included", MAPPING_LABELS.INCLUDED, row.included, "checkbox");
  grid.append(status, actions);


  /** Shows only the settings used by the selected field type */
  function updateType() {
    const type = inputs.type.value;
    const constant = type === TYPE.CONSTANT;
    const checkbox = type === TYPE.CHECKBOX;
    inputs.required.parentElement.hidden = constant;
    inputs.checked.parentElement.hidden = !checkbox;
    inputs.default.parentElement.hidden = constant || checkbox;
    inputs.value.parentElement.hidden = !constant;
    inputs.hidden.parentElement.hidden = !constant;
    inputs.options.parentElement.hidden = type !== TYPE.DROPDOWN;
    for (const name of ["source", "search", "display", "populate"]) {
      inputs[name].parentElement.hidden = type !== TYPE.LOOKUP;
    }
  }


  // SAVE
  /** Validates the edited field before changing any shared draft */
  function commit() {
    const name = inputs.formName.value.trim();
    const id = inputs.id.value.trim();
    const label = inputs.label.value.trim();
    const type = inputs.type.value;
    if (!name || !label || !type || !id || /[{}=]/.test(id)) {
      throw new Error(BUILDER_ERRORS.INVALID_FIELD);
    }
    if (others.some(item => item.field.id === id)) {
      throw new Error(BUILDER_ERRORS.DUPLICATE_ID);
    }
    const targets = lines(inputs.targets);
    if (!targets.length) throw new Error(BUILDER_ERRORS.MISSING_SELECTOR);
    const used = new Set(others.filter(item => item.included).flatMap(item => item.targets));
    for (const target of targets) {
      document.querySelector(target);
      if (inputs.included.checked && used.has(target)) {
        throw new Error(BUILDER_ERRORS.DUPLICATE_SELECTOR(target));
      }
      used.add(target);
    }
    const field = {
      id,
      label,
      type,
      required: type !== TYPE.CONSTANT && inputs.required.checked
    };
    if (type === TYPE.CONSTANT) {
      field.value = inputs.value.value;
      field.visible = !inputs.hidden.checked;
    } else if (type === TYPE.CHECKBOX) {
      field.default = inputs.checked.checked;
    } else if (inputs.default.value !== "") {
      field.default = inputs.default.value;
    }
    if (type === TYPE.DROPDOWN) {
      field.options = readOptions(inputs.options);
      if (field.default !== undefined && !field.options.some(o => o.value === field.default)) {
        throw new Error(BUILDER_ERRORS.INVALID_DEFAULT);
      }
    }
    if (type === TYPE.LOOKUP) {
      readLookup(field, inputs, new Set([id, ...others.map(item => item.field.id)]), original.id);
    }
    if (id !== original.id) {
      for (const item of others) {
        const populate = item.field.populate;
        for (const column of Object.keys(populate || {})) {
          if (populate[column] === original.id) populate[column] = id;
        }
      }
    }
    form.name = name;
    Object.assign(row, {
      field,
      targets,
      group: inputs.group.value.trim(),
      included: inputs.included.checked,
      needsReview: false
    });
  }


  // EVENTS
  inputs.type.onchange = updateType;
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
  return new Promise(resolve => {
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "saved");
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
