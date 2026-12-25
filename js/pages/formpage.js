// IMPORTS
import { createPageRuntime } from "../core/pageruntime.js";
import { loadConfiguration, getFormConfig } from "../core/configmanager.js";
import { createWorkflowManager } from "../core/workflowmanager.js";
import { clearLookupCache } from "../core/lookupmanager.js";
import { buildWebsiteSelectionPane } from "../panes/websiteselectionpane.js";
import { buildFormSectionPane } from "../panes/formsectionpane.js";
import { buildWorkflowPane } from "../panes/workflowpane.js";
import { buildStatusPane } from "../panes/statuspane.js";

// STATE
const EXTENSION = globalThis.browser || globalThis.chrome;

const INITIAL_STATE = [
  ["websiteId", null],
  ["formId", null],
  ["targetTab", null],
  ["tabId", null],
  ["workflowRunning", false]
];

// APPEARANCE
/** Applies configured appearance settings to the stylesheet variables */
function applyAppearance(settings) {
  const root = document.documentElement;
  if (settings.font_family) {
    root.style.setProperty("--font-family", settings.font_family);
  }
  if (settings.font_size) {
    root.style.setProperty("--font-size", `${settings.font_size}px`);
  }
  if (settings.form_width) {
    root.style.setProperty("--form-width", `${settings.form_width}px`);
  }
  if (settings.label_width) {
    root.style.setProperty("--label-width", `${settings.label_width}px`);
  }
}


// CONNECTION
/** Retrieves the original website tab from the browser extension */
async function getTargetTab() {
  if (!EXTENSION?.runtime?.sendMessage) return null;
  const response = await EXTENSION.runtime.sendMessage({
    type: "target:get"
  });
  if (!response?.success) {
    throw new Error(response?.error || "Unable to retrieve target website.");
  }
  return response.targetTab;
}


// BUILD
/** Initialises the form page and coordinates its application panes */
export async function initFormPage() {
  const config = await loadConfiguration();
  applyAppearance(config.appearance);
  const runtime = createPageRuntime({
    pageTitle: config.application.title,
    initialState: INITIAL_STATE
  });
  const { shell, events, state, lifecycle } = runtime;
  const api = { events, state, lifecycle };
  const workflowManager = createWorkflowManager(api);
  const sectionPanes = [];
  let workflowPane = null;
  let renderVersion = 0;

  // STATUS
  /** Publishes an application status message */
  function setStatus(message, type = "info") {
    events.emit("status:changed", { message, type });
  }

  // FIELD ACCESS
  /** Retrieves the pane containing the requested field */
  function findFieldPane(fieldId) {
    const pane = sectionPanes.find((item) => item.hasField(fieldId));
    if (!pane) throw new Error(`Field not found: ${fieldId}`);
    return pane;
  }

  /** Retrieves an individual field value from any form section */
  function getFieldValue(fieldId) {
    return findFieldPane(fieldId).getFieldValue(fieldId);
  }

  /** Updates an individual field in any form section */
  function setFieldValue(fieldId, value) {
    findFieldPane(fieldId).setFieldValue(fieldId, value);
  }

  /** Collects all field values from the active form sections */
  function getValues() {
    const values = Object.create(null);
    for (const pane of sectionPanes) {
      Object.assign(values, pane.getValues());
    }
    return values;
  }

  // FORM OPERATIONS
  /** Restores every form section to its configured default values */
  function clearForm() {
    for (const pane of sectionPanes) {
      pane.clearForm();
    }
    events.emit("status:clear");
  }

  /** Validates all form sections and focuses the first invalid field */
  function validateForm() {
    let valid = true;
    for (const pane of sectionPanes) {
      const sectionValid = pane.validateForm(valid);
      if (!sectionValid) valid = false;
    }
    return valid;
  }

  // FORM INTERFACE
  /** Provides the shared form operations used by the workflow manager */
  const formApi = {
    getFieldValue,
    setFieldValue,
    getValues,
    clearForm,
    validateForm
  };

  // STATIC PANES
  /** Creates the persistent application status pane */
  const statusPane = buildStatusPane({
    message: "Ready"
  }, api);
  lifecycle.add(statusPane.destroy);

  // CONNECTION
  /** Retrieves the initial connection without preventing offline form loading */
  let connectionError = null;
  try {
    const targetTab = await getTargetTab();
    state.set("targetTab", targetTab);
  } catch (error) {
    connectionError = error.message;
    state.set("targetTab", null);
  }
  if (lifecycle.isDestroyed()) return runtime;

  /** Creates the website and form selection pane */
  const selectionPane = buildWebsiteSelectionPane({}, api);
  lifecycle.add(selectionPane.destroy);
  shell.contentHost.appendChild(selectionPane.node);
  shell.contentHost.appendChild(statusPane.node);

  // CLEANUP
  /** Removes the current workflow pane and all dynamic form sections */
  function destroyFormPanes() {
    if (workflowPane) {
      workflowPane.destroy();
      workflowPane.node.remove();
      workflowPane = null;
    }
    for (const pane of sectionPanes) {
      pane.destroy();
      pane.node.remove();
    }
    sectionPanes.length = 0;
  }

  /** Removes partially constructed panes following an interrupted render */
  function destroyPendingPanes(panes) {
    for (const pane of panes) {
      pane.destroy();
      pane.node.remove();
    }
    panes.length = 0;
  }

  // RENDER
  /** Generates all form sections and workflow buttons from configuration */
  async function renderForm(websiteId, formId) {
    const version = ++renderVersion;
    destroyFormPanes();
    if (!websiteId || !formId) {
      setStatus("Select a website and form.");
      return;
    }
    const pendingPanes = [];
    try {
      setStatus("Loading form...");
      const formConfig = getFormConfig(websiteId, formId);
      for (const section of formConfig.sections) {
        const pane = await buildFormSectionPane(section, {
          ...api,
          setFieldValue
        });
        pendingPanes.push(pane);
        if (version !== renderVersion || lifecycle.isDestroyed()) {
          destroyPendingPanes(pendingPanes);
          return;
        }
      }
      const fragment = document.createDocumentFragment();
      for (const pane of pendingPanes) {
        sectionPanes.push(pane);
        fragment.appendChild(pane.node);
      }
      pendingPanes.length = 0;
      workflowPane = buildWorkflowPane({
        buttons: formConfig.buttons
      }, {
        ...api,
        workflowManager,
        formApi
      });
      fragment.appendChild(workflowPane.node);
      shell.contentHost.insertBefore(fragment, statusPane.node);
      if (Number.isInteger(state.get("tabId"))) {
        setStatus("Ready", "success");
      } else {
        setStatus("Form loaded. No matching website connected.", "warning");
      }
    } catch (error) {
      destroyPendingPanes(pendingPanes);
      if (version !== renderVersion || lifecycle.isDestroyed()) return;
      destroyFormPanes();
      setStatus(error.message, "error");
    }
  }

  // EVENTS
  /** Rebuilds the dynamic panes when a different form is selected */
  function onFormChange(event) {
    const { websiteId, formId } = event.detail;
    renderForm(websiteId, formId);
  }

  /** Prevents editing while a workflow is executing */
  function onWorkflowChange(event) {
    const running = event.detail.value === true;
    for (const pane of sectionPanes) {
      pane.node.inert = running;
      pane.node.setAttribute("aria-busy", String(running));
    }
  }

  /** Updates the connection when the target browser tab is closed */
  function onTabRemoved(tabId) {
    const targetTab = state.get("targetTab");
    if (!targetTab || targetTab.id !== tabId) return;
    state.set("targetTab", null);
    setStatus("The target website tab has been closed.", "warning");
  }

  // SUBSCRIPTIONS
  lifecycle.add(events.on("form:changed", onFormChange));
  lifecycle.add(events.on("state:changed:workflowRunning", onWorkflowChange));

  if (EXTENSION?.tabs?.onRemoved) {
    EXTENSION.tabs.onRemoved.addListener(onTabRemoved);
    lifecycle.add(function () {
      EXTENSION.tabs.onRemoved.removeListener(onTabRemoved);
    });
  }

  // LIFECYCLE
  /** Releases dynamic panes, workflow resources and cached lookup data */
  lifecycle.add(function () {
    renderVersion++;
    destroyFormPanes();
    workflowManager.destroy();
    clearLookupCache();
  });

  // INITIALISE
  /** Renders the initial form selected by the website selection pane */
  await renderForm(
    state.get("websiteId"),
    state.get("formId")
  );
  if (connectionError && !lifecycle.isDestroyed()) {
    setStatus(connectionError, "warning");
  }
  return runtime;
}