// IMPORTS
import { el, clearHost, renderHostTitle } from "../core/helpers.js";
import {
  getWebsites,
  getForms,
  findWebsiteByUrl
} from "../core/configmanager.js";

// STATE
const PANE_CLASS = "pane pane-host--website-selection";
const GRID_CLASS = "form-grid";
const ROW_CLASS = "form-row";
const LABEL_CLASS = "form-label";
const SELECT_CLASS = "form-select";
const STATUS_CLASS = "connection-status";
const WEBSITE_SELECT_ID = "website-select";
const FORM_SELECT_ID = "form-select";
const CONNECTION_STATUS_ID = "connection-status";

// BUILD
/** Creates a labelled dropdown row */
function createSelectRow(id, labelText) {
  const row = el("div", ROW_CLASS);
  const label = el("label", LABEL_CLASS, labelText);
  const select = el("select", SELECT_CLASS);
  label.htmlFor = id;
  select.id = id;
  select.name = id;
  row.append(label, select);
  return { row, select };
}


/** Creates the website connection status row */
function createConnectionRow() {
  const row = el("div", ROW_CLASS);
  const label = el("span", LABEL_CLASS, "Connection");
  const status = el("div", STATUS_CLASS, "Not connected");
  status.id = CONNECTION_STATUS_ID;
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  row.append(label, status);
  return { row, status };
}


/** Creates a dropdown option */
function createOption(value, label) {
  const option = el("option", "", label);
  option.value = value;
  return option;
}


/** Populates the website dropdown with enabled configurations */
function populateWebsites(select) {
  clearHost(select);
  select.appendChild(createOption("", "Select a website"));
  for (const website of getWebsites()) {
    select.appendChild(createOption(website.id, website.name));
  }
}


/** Populates the form dropdown for the selected website */
function populateForms(select, websiteId) {
  clearHost(select);
  if (!websiteId) {
    select.appendChild(createOption("", "Select a form"));
    select.disabled = true;
    return;
  }
  const forms = getForms(websiteId);
  if (forms.length > 1) {
    select.appendChild(createOption("", "Select a form"));
  }
  for (const form of forms) {
    select.appendChild(createOption(form.id, form.name));
  }
  select.disabled = false;
  if (forms.length === 1) select.value = forms[0].id;
}


// CONNECTION
/** Updates the connection status text and colour */
function updateConnectionStatus(status, message, type) {
  status.className = STATUS_CLASS;
  status.classList.add(type);
  status.textContent = message;
}


/** Checks whether the target tab matches the selected website */
function getMatchingWebsite(targetTab) {
  if (!targetTab || !Number.isInteger(targetTab.id) || !targetTab.url) {
    return null;
  }
  return findWebsiteByUrl(targetTab.url);
}


// PANE
/** Builds the website selection pane and registers its event handlers */
export function buildWebsiteSelectionPane(settings = {}, api) {
  const { events, state } = api;
  const host = el("section", PANE_CLASS);
  const grid = el("div", GRID_CLASS);
  const websiteControl = createSelectRow(WEBSITE_SELECT_ID, "Website");
  const formControl = createSelectRow(FORM_SELECT_ID, "Form");
  const connectionControl = createConnectionRow();
  const websiteSelect = websiteControl.select;
  const formSelect = formControl.select;
  const connectionStatus = connectionControl.status;
  renderHostTitle(host, settings.title || "Website Selection");
  grid.append(
    websiteControl.row,
    formControl.row,
    connectionControl.row
  );
  host.appendChild(grid);
  populateWebsites(websiteSelect);

  // CONNECTION
  /** Associates the selected website with a matching target tab */
  function refreshConnection() {
    const targetTab = state.get("targetTab");
    const matchedWebsite = getMatchingWebsite(targetTab);
    const websiteId = websiteSelect.value;
    if (!targetTab || !targetTab.url) {
      state.set("tabId", null);
      updateConnectionStatus(
        connectionStatus,
        "Not connected",
        "disconnected"
      );
      return;
    }
    if (!matchedWebsite) {
      state.set("tabId", null);
      updateConnectionStatus(
        connectionStatus,
        "Website not configured",
        "disconnected"
      );
      return;
    }
    if (matchedWebsite.id !== websiteId) {
      state.set("tabId", null);
      updateConnectionStatus(
        connectionStatus,
        "Selected website does not match the target tab",
        "disconnected"
      );
      return;
    }
    state.set("tabId", targetTab.id);
    updateConnectionStatus(
      connectionStatus,
      `Connected to ${matchedWebsite.name}`,
      "connected"
    );
  }

  // SELECTION
  /** Updates the shared selection and notifies other panes */
  function updateSelection() {
    const websiteId = websiteSelect.value || null;
    const formId = formSelect.value || null;
    state.set("websiteId", websiteId);
    state.set("formId", formId);
    refreshConnection();
    events.emit("form:changed", {
      websiteId,
      formId
    });
  }

  /** Loads available forms when the website selection changes */
  function onWebsiteChange() {
    populateForms(formSelect, websiteSelect.value);
    updateSelection();
  }

  /** Updates the selected form */
  function onFormChange() {
    updateSelection();
  }

  /** Automatically selects the website matching the target browser tab */
  function onTargetTabChange() {
    const targetTab = state.get("targetTab");
    const matchedWebsite = getMatchingWebsite(targetTab);
    if (matchedWebsite && websiteSelect.value !== matchedWebsite.id) {
      websiteSelect.value = matchedWebsite.id;
      onWebsiteChange();
      return;
    }
    refreshConnection();
  }

  /** Disables selection controls while a workflow is running */
  function onWorkflowChange(event) {
    const running = event.detail.value === true;
    websiteSelect.disabled = running;
    formSelect.disabled = running || !websiteSelect.value;
  }

  // INITIALISE
  /** Restores an existing selection or identifies the target website */
  function initialiseSelection() {
    const targetTab = state.get("targetTab");
    const matchedWebsite = getMatchingWebsite(targetTab);
    const savedWebsiteId = state.get("websiteId");
    const savedFormId = state.get("formId");
    const websiteId = matchedWebsite?.id || savedWebsiteId || "";
    websiteSelect.value = websiteId;
    populateForms(formSelect, websiteSelect.value);
    if (savedFormId && savedWebsiteId === websiteSelect.value) {
      const availableForms = Array.from(formSelect.options);
      if (availableForms.some((option) => option.value === savedFormId)) {
        formSelect.value = savedFormId;
      }
    }
    updateSelection();
  }

  // EVENTS
  websiteSelect.addEventListener("change", onWebsiteChange);
  formSelect.addEventListener("change", onFormChange);
  const offTargetTab = events.on("state:changed:targetTab", onTargetTabChange);
  const offWorkflow = events.on("state:changed:workflowRunning", onWorkflowChange);
  initialiseSelection();

  // CLEANUP
  /** Removes dropdown listeners and event subscriptions */
  function destroy() {
    websiteSelect.removeEventListener("change", onWebsiteChange);
    formSelect.removeEventListener("change", onFormChange);
    offTargetTab();
    offWorkflow();
  }

  return { node: host, destroy };
}