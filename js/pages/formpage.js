// IMPORTS
import { createPageRuntime } from "../core/pageruntime.js";
import {
  loadConfiguration,
  hasWebsiteConfig,
  getWebsiteConfig,
  getFormConfig
} from "../core/configmanager.js";
import { createWorkflowManager } from "../core/workflowmanager.js";
import { clearLookupCache } from "../core/lookupmanager.js";
import { buildWebsiteSelectionPane } from "../panes/websiteselectionpane.js";
import { buildFormSectionPane } from "../panes/formsectionpane.js";
import { buildWorkflowPane } from "../panes/workflowpane.js";
import { buildStatusPane } from "../panes/statuspane.js";
import { buildConfigOverviewPage } from "./configoverviewpage.js";
import { buildConfigViewerPage } from "./configviewerpage.js";
import { openConfigHelpPage } from "./confighelppage.js";

// CONSTANTS
const EXTENSION = globalThis.browser || globalThis.chrome;

const INITIAL_STATE = [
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
  let activeConfiguration = null;
  let activeFormId = null;
  let rendering = false;

  // STATUS
  /** Publishes an application status message */
  function setStatus(message, type = "info") {
    events.emit("status:changed", { message, type });
  }


  /** Updates application status according to configuration and connection */
  function refreshStatus() {
    if (rendering || lifecycle.isDestroyed()) return;
    if (!hasWebsiteConfig()) {
      setStatus("Load a configuration file.");
      return;
    }
    if (!state.get("formId")) {
      setStatus("Select a form.");
      return;
    }
    if (!Number.isInteger(state.get("tabId"))) {
      setStatus("Form loaded. Website not connected.", "warning");
      return;
    }
    setStatus("Ready", "success");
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
    message: "Load a configuration file."
  }, api);
  lifecycle.add(statusPane.destroy);

  /** Creates the configuration and form selection pane */
  const selectionPane = buildWebsiteSelectionPane({}, api);
  lifecycle.add(selectionPane.destroy);
  shell.contentHost.appendChild(selectionPane.node);
  shell.contentHost.appendChild(statusPane.node);

  // CONFIGURATION PAGES
  /** Creates the configuration inspection dialogs */
  const configViewerPage = buildConfigViewerPage();
  const configOverviewPage = buildConfigOverviewPage();
  shell.appRoot.append(
    configViewerPage.node,
    configOverviewPage.node
  );
  lifecycle.add(configViewerPage.destroy);
  lifecycle.add(configOverviewPage.destroy);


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
  /** Generates form sections and workflow buttons from the active configuration */
  async function renderForm(formId) {
    if (lifecycle.isDestroyed()) return;
    const configuration = hasWebsiteConfig()
      ? getWebsiteConfig()
      : null;
    if (
      configuration === activeConfiguration &&
      formId === activeFormId &&
      (rendering || workflowPane)
    ) {
      refreshStatus();
      return;
    }
    const version = ++renderVersion;
    rendering = false;
    destroyFormPanes();
    activeConfiguration = configuration;
    activeFormId = formId || null;
    if (!configuration) {
      setStatus("Load a configuration file.");
      return;
    }
    if (!formId) {
      setStatus("Select a form.");
      return;
    }
    const pendingPanes = [];
    rendering = true;
    try {
      setStatus("Loading form...");
      const formConfig = getFormConfig(formId);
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
      rendering = false;
      refreshStatus();
    } catch (error) {
      destroyPendingPanes(pendingPanes);
      if (version !== renderVersion || lifecycle.isDestroyed()) return;
      destroyFormPanes();
      activeFormId = null;
      rendering = false;
      setStatus(error.message, "error");
    }
  }


  // EVENTS
  /** Rebuilds the dynamic panes when a different form is selected */
  function onFormChange(event) {
    const { formId } = event.detail;
    return renderForm(formId);
  }


  /** Clears previous form resources when a configuration is loaded */
  function onConfigurationChange() {
    renderVersion++;
    rendering = false;
    configViewerPage.close();
    configOverviewPage.close();
    destroyFormPanes();
    clearLookupCache();
    activeConfiguration = null;
    activeFormId = null;
    setStatus("Configuration loaded.");
  }


  /** Clears cached lookup datasets when a local folder changes */
  function onLookupChange() {
    clearLookupCache();
  }


  /** Prevents editing while a workflow is executing */
  function onWorkflowChange(event) {
    const running = event.detail.value === true;
    for (const pane of sectionPanes) {
      pane.node.inert = running;
      pane.node.setAttribute("aria-busy", String(running));
    }
  }


  /** Updates application status when the website connection changes */
  function onConnectionChange() {
    refreshStatus();
  }


  /** Updates the connection when the target browser tab is closed */
  function onTabRemoved(tabId) {
    const targetTab = state.get("targetTab");
    if (!targetTab || targetTab.id !== tabId) return;
    state.set("tabId", null);
    state.set("targetTab", null);
    setStatus("The target website tab has been closed.", "warning");
  }


  // SUBSCRIPTIONS
  lifecycle.add(events.on(
    "configuration:changed",
    onConfigurationChange
  ));
  lifecycle.add(events.on(
    "lookup:changed",
    onLookupChange
  ));
  lifecycle.add(events.on(
    "form:changed",
    onFormChange
  ));
  lifecycle.add(events.on(
    "state:changed:workflowRunning",
    onWorkflowChange
  ));
  lifecycle.add(events.on(
    "state:changed:tabId",
    onConnectionChange
  ));
  lifecycle.add(events.on(
    "navigation:view-config",
    configViewerPage.open
  ));
  lifecycle.add(events.on(
    "navigation:config-overview",
    configOverviewPage.open
  ));
  lifecycle.add(events.on(
    "navigation:config-help",
    openConfigHelpPage
  ));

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
    activeConfiguration = null;
    activeFormId = null;
  });

  // INITIALISE
  /** Initialises the page without a preselected website */
  await renderForm(state.get("formId"));
  return runtime;
}