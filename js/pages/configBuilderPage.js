// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";
import { createPageRuntime } from "../core/pageRuntime.js";
import { createFormDrafts, buildConfig, formatConfig } from "../core/configBuilder.js";
import { buildTabSelectionPane } from "../panes/tabSelectionPane.js";
import { buildFieldDetectionPane } from "../panes/fieldDetectionPane.js";
import { showMappingEditor } from "../panes/mappingEditorPane.js";

// CONSTANTS
const {
  BUILDER_ACTIONS,
  BUILDER_ERRORS,
  BUILDER_LABELS,
  BUILDER_MESSAGES,
  BUILDER_SETTINGS,
  CSS_CLASSES
} = globalThis.WebFormFillerConstants;


// DETECTION
/** Runs the detector in the selected website's main document */
async function detectFields(tab) {
  const [frame] = await browser.scripting.executeScript({
    target: { tabId: tab.id, allFrames: false },
    files: BUILDER_SETTINGS.DETECTION_FILES
  });
  if (!Array.isArray(frame?.result)) {
    throw new Error(frame?.error?.message || BUILDER_ERRORS.DETECTION);
  }
  return frame.result;
}


// GENERATED MAPPING
/** Groups included destinations by their shared Form Filler field */
function collectMappings(drafts) {
  const groups = new Map();
  let count = 0;
  for (const form of drafts) {
    for (const row of form.rows) {
      if (!row.included || !row.targets.length) continue;
      const field = row.field;
      if (!groups.has(field)) groups.set(field, []);
      const tab = row.tabPath.map(item => item.name).join(" / ") ||
        row.tabName || "—";
      const name = row.standalone ?
        BUILDER_LABELS.OUTSIDE_FORMS : row.formName || form.name;
      for (const selector of row.targets) {
        const id = row.websiteId && selector === "#" + CSS.escape(row.websiteId) ?
          row.websiteId : selector;
        groups.get(field).push({
          id,
          selector,
          name,
          tab
        });
        count++;
      }
    }
  }
  return { groups, count };
}


/** Creates the read-only generated mapping overview */
function buildMappingOverview() {
  const node = el("section", CSS_CLASSES.PANE + " mapping-overview");
  const title = renderHostTitle(node, BUILDER_LABELS.GENERATED_MAPPING);
  const summary = el("p", CSS_CLASSES.FIELD_DESCRIPTION);
  const table = el("table", CSS_CLASSES.OVERVIEW_TABLE + " mapping-table");
  const header = el("tr");
  title.append(el(
    "small",
    "mapping-read-only",
    " · " + BUILDER_LABELS.READ_ONLY
  ));
  table.setAttribute("aria-label", BUILDER_LABELS.GENERATED_MAPPING);
  for (const label of BUILDER_LABELS.MAPPING_COLUMNS) {
    const cell = el("th", "", label);
    cell.scope = "col";
    header.append(cell);
  }
  table.createTHead().append(header);
  node.append(summary, table);
  node.hidden = true;
  let previous = "";


  /** Updates the overview when field names or destinations change */
  function refresh(drafts) {
    const { groups, count } = collectMappings(drafts);
    node.hidden = !drafts.length;
    const signature = JSON.stringify(Array.from(
      groups,
      ([field, targets]) => [field.id, field.label, targets]
    ));
    if (signature === previous) return;
    previous = signature;
    summary.textContent = count ?
      BUILDER_MESSAGES.MAPPING_SUMMARY(groups.size, count) :
      BUILDER_MESSAGES.EMPTY_MAPPING;
    table.hidden = !count;
    for (const body of Array.from(table.tBodies)) body.remove();
    for (const [field, targets] of groups) {
      const body = table.createTBody();
      const heading = el("th", "", field.label);
      heading.scope = "rowgroup";
      heading.rowSpan = targets.length;
      heading.append(el("div", CSS_CLASSES.FIELD_DESCRIPTION, field.id));
      for (const [index, target] of targets.entries()) {
        const row = el("tr");
        if (index === 0) row.append(heading);
        const website = el("code", "", target.id);
        website.title = target.selector;
        row.insertCell().append(website);
        row.insertCell().textContent = target.name;
        row.insertCell().textContent = target.tab;
        body.append(row);
      }
    }
  }


  // RESULT
  return { node, refresh };
}


// EXPORT
/** Downloads a plain JSON configuration without the CSV files */
function downloadConfig(pageUrl, json) {
  const page = new URL(pageUrl);
  const name = (page.hostname + page.pathname).replace(/[^a-z0-9.-]+/gi, "_");
  const file = new Blob([json + "\n"], {
    type: BUILDER_SETTINGS.JSON_MIME_TYPE
  });
  const url = URL.createObjectURL(file);
  const link = el("a");
  link.href = url;
  link.download = name.replace(/_+$/, "") + ".json";
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(
      () => URL.revokeObjectURL(url),
      BUILDER_SETTINGS.URL_REVOKE_DELAY
    );
  }
}


// PAGE
/** Coordinates detection, shared fields, mapping overview and JSON generation */
export function initConfigBuilderPage() {
  const runtime = createPageRuntime({
    pageTitle: BUILDER_LABELS.TITLE
  });
  const { shell, lifecycle } = runtime;
  const overview = buildMappingOverview();
  const output = el("section", CSS_CLASSES.PANE + " generated-json");
  const source = el("p", CSS_CLASSES.FIELD_DESCRIPTION);
  const actions = el("div", CSS_CLASSES.WORKFLOW_ACTIONS);
  const preview = el("button", CSS_CLASSES.FORM_BUTTON, BUILDER_ACTIONS.PREVIEW);
  const download = el("button", CSS_CLASSES.FORM_BUTTON, BUILDER_ACTIONS.EXPORT);
  const status = el("p", CSS_CLASSES.FIELD_DESCRIPTION);
  const code = el("pre", CSS_CLASSES.CONFIG_JSON);
  let drafts = [];
  let pageUrl = "";
  let dirty = false;
  const fields = buildFieldDetectionPane({}, {
    onEdit,
    onChange
  });
  const tabs = buildTabSelectionPane({}, {
    detectFields,
    onDetected
  });
  renderHostTitle(output, BUILDER_LABELS.GENERATED_JSON);
  preview.type = download.type = "button";
  output.hidden = code.hidden = true;
  status.setAttribute("role", "status");
  actions.append(preview, download);
  output.append(source, actions, status, code);
  shell.main.append(
    tabs.node,
    fields.node,
    overview.node,
    output
  );


  // DRAFTS
  /** Creates a combined draft containing all detected tabs and website forms */
  function onDetected(tab, detected) {
    if (lifecycle.isDestroyed()) return;
    if (dirty && !window.confirm(BUILDER_MESSAGES.REPLACE_DRAFT)) {
      status.textContent = BUILDER_MESSAGES.KEPT_DRAFT(pageUrl);
      return;
    }
    drafts = createFormDrafts(detected, true);
    pageUrl = drafts.length ? tab.url : "";
    source.textContent = pageUrl ? BUILDER_MESSAGES.SOURCE(pageUrl) : "";
    fields.setDrafts(drafts);
    overview.refresh(drafts);
    output.hidden = !drafts.length;
    dirty = false;
    clearPreview();
  }


  /** Clears outdated JSON when the draft changes */
  function clearPreview() {
    code.hidden = true;
    code.textContent = "";
    status.textContent = "";
  }


  /** Tracks changes and automatically updates the generated mapping */
  function onChange() {
    dirty = true;
    clearPreview();
    overview.refresh(drafts);
  }


  /** Applies advanced field settings to the active draft */
  async function onEdit(form, row) {
    const saved = await showMappingEditor(form, row);
    if (!saved || lifecycle.isDestroyed() || !drafts.includes(form)) return;
    fields.refresh();
    onChange();
  }


  // OUTPUT
  /** Generates validated JSON from the current field selections */
  function generate(exportFile) {
    if (!drafts.length) return;
    clearPreview();
    try {
      const config = buildConfig(pageUrl, drafts);
      const json = formatConfig(config);
      if (exportFile) {
        downloadConfig(pageUrl, json);
        status.textContent = BUILDER_MESSAGES.DOWNLOAD;
      } else {
        code.textContent = json;
        code.hidden = false;
        status.textContent = BUILDER_MESSAGES.PREVIEW;
      }
    } catch (error) {
      status.textContent = error.message;
    }
  }


  // EVENTS
  /** Warns before leaving a modified draft */
  function beforeUnload(event) {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = true;
  }


  preview.onclick = () => generate(false);
  download.onclick = () => generate(true);
  window.addEventListener("beforeunload", beforeUnload);
  lifecycle.add(tabs.destroy);
  lifecycle.add(fields.destroy);


  // CLEANUP
  /** Releases page handlers, draft references and generated content */
  lifecycle.add(() => {
    window.removeEventListener("beforeunload", beforeUnload);
    preview.onclick = download.onclick = null;
    drafts = [];
    pageUrl = "";
    source.textContent = "";
    overview.refresh(drafts);
    clearPreview();
  });


  // RESULT
  return runtime;
}