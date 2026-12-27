// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";
import { createPageRuntime } from "../core/pageRuntime.js";
import { createFormDrafts, buildConfig, formatConfig } from "../core/configBuilder.js";
import { buildTabSelectionPane } from "../panes/tabSelectionPane.js";
import { buildFieldDetectionPane } from "../panes/fieldDetectionPane.js";
import { showMappingEditor } from "../panes/mappingEditorPane.js";
import { openConfigHelpPage } from "./configHelpPage.js";

// CONSTANTS
const {
  BUILDER_ACTIONS,
  BUILDER_ERRORS,
  BUILDER_LABELS,
  BUILDER_MESSAGES,
  BUILDER_SETTINGS,
  CSS_CLASSES,
  EVENTS,
  FIELD_TYPES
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


// VALIDATION
/** Prevents CSV lookups from targeting excluded fields */
function validateLookups(config) {
  for (const form of config.forms) {
    const fields = form.sections.flatMap(section => section.fields);
    const ids = new Set(fields.map(field => field.id));
    for (const field of fields) {
      if (field.type !== FIELD_TYPES.LOOKUP) continue;
      for (const id of Object.values(field.populate || {})) {
        if (!ids.has(id)) {
          throw new Error(BUILDER_ERRORS.EXCLUDED_FIELD(id, field.label));
        }
      }
    }
  }
}


// EXPORT
/** Downloads a plain JSON configuration without the CSV files */
function downloadConfig(pageUrl, json) {
  const page = new URL(pageUrl);
  const name = (page.hostname + page.pathname).replace(/[^a-z0-9.-]+/gi, "_");
  const file = new Blob([json + "\n"], { type: BUILDER_SETTINGS.JSON_MIME_TYPE });
  const url = URL.createObjectURL(file);
  const link = el("a");
  link.href = url;
  link.download = name.replace(/_+$/, "") + ".json";
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), BUILDER_SETTINGS.URL_REVOKE_DELAY);
  }
}


// PAGE
/** Coordinates detection, mapping, preview and JSON export */
export function initConfigBuilderPage() {
  const runtime = createPageRuntime({ pageTitle: BUILDER_LABELS.TITLE });
  const { shell, events, lifecycle } = runtime;
  const output = el("section", CSS_CLASSES.PANE);
  const source = el("p", CSS_CLASSES.FIELD_DESCRIPTION);
  const actions = el("div", CSS_CLASSES.WORKFLOW_ACTIONS);
  const preview = el("button", CSS_CLASSES.FORM_BUTTON, BUILDER_ACTIONS.PREVIEW);
  const download = el("button", CSS_CLASSES.FORM_BUTTON, BUILDER_ACTIONS.EXPORT);
  const status = el("p", CSS_CLASSES.FIELD_DESCRIPTION);
  const code = el("pre", CSS_CLASSES.CONFIG_JSON);
  let drafts = [];
  let pageUrl = "";
  let dirty = false;
  const fields = buildFieldDetectionPane({}, { onEdit, onChange });
  const tabs = buildTabSelectionPane({}, { detectFields, onDetected });
  renderHostTitle(output, BUILDER_LABELS.CONFIGURATION);
  preview.type = download.type = "button";
  output.hidden = code.hidden = true;
  status.setAttribute("role", "status");
  actions.append(preview, download);
  output.append(source, actions, status, code);
  shell.main.append(tabs.node, fields.node, output);


  // DRAFTS
  /** Replaces the current draft or clears it after an empty scan */
  function onDetected(tab, detected) {
    if (dirty && !window.confirm(BUILDER_MESSAGES.REPLACE_DRAFT)) {
      status.textContent = BUILDER_MESSAGES.KEPT_DRAFT(pageUrl);
      return;
    }
    drafts = createFormDrafts(detected);
    pageUrl = drafts.length ? tab.url : "";
    source.textContent = pageUrl ? BUILDER_MESSAGES.SOURCE(pageUrl) : "";
    fields.setDrafts(drafts);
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


  /** Tracks edits and selection changes */
  function onChange() {
    dirty = true;
    clearPreview();
  }


  /** Applies saved edits only to the active draft */
  async function onEdit(form, row) {
    const saved = await showMappingEditor(form, row);
    if (!saved || lifecycle.isDestroyed() || !drafts.includes(form)) return;
    fields.refresh();
    onChange();
  }


  // OUTPUT
  /** Builds fresh JSON for either action */
  function generate(exportFile) {
    if (!drafts.length) return;
    clearPreview();
    try {
      const config = buildConfig(pageUrl, drafts);
      validateLookups(config);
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
  lifecycle.add(events.on(EVENTS.CONFIG_HELP, openConfigHelpPage));
  lifecycle.add(tabs.destroy);
  lifecycle.add(fields.destroy);


  // CLEANUP
  lifecycle.add(() => {
    window.removeEventListener("beforeunload", beforeUnload);
    preview.onclick = download.onclick = null;
    drafts = [];
    pageUrl = "";
    clearPreview();
  });
  return runtime;
}