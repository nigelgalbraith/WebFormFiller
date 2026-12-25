// IMPORTS
import { el, clearHost, renderHostTitle } from "../core/helpers.js";
import {
  loadWebsiteConfig,
  clearWebsiteConfig,
  hasWebsiteConfig,
  getWebsiteConfig,
  getConfigurationName,
  getForms,
  loadLookupFiles
} from "../core/configmanager.js";

// CONSTANTS
const EXTENSION = globalThis.browser || globalThis.chrome;
const PANE_CLASS = "pane pane-host--website-selection";
const GRID_CLASS = "form-grid";
const ROW_CLASS = "form-row";
const LABEL_CLASS = "form-label";
const SELECT_CLASS = "form-select";
const STATUS_CLASS = "connection-status";
const CONFIG_INPUT_ID = "config-input";
const LOOKUP_INPUT_ID = "lookup-input";
const FORM_SELECT_ID = "form-select";
const CONNECTION_STATUS_ID = "connection-status";

// BUILD
/** Creates a local file selection row */
function createFileRow(id, labelText, buttonText, directory = false) {
  const row = el("div", ROW_CLASS);
  const label = el("label", LABEL_CLASS, labelText);
  const container = el("div", "file-selection");
  const input = el("input");
  const button = el("button", "form-button", buttonText);
  const status = el("div", STATUS_CLASS, "Not selected");
  label.htmlFor = id;
  input.id = id;
  input.type = "file";
  input.hidden = true;
  button.type = "button";
  if (directory) {
    input.multiple = true;
    input.setAttribute("webkitdirectory", "");
  } else {
    input.accept = ".json,application/json";
  }
  container.append(button, input, status);
  row.append(label, container);
  return { row, input, button, status };
}


/** Creates the form selection row */
function createFormRow() {
  const row = el("div", ROW_CLASS);
  const label = el("label", LABEL_CLASS, "Form");
  const select = el("select", SELECT_CLASS);
  label.htmlFor = FORM_SELECT_ID;
  select.id = FORM_SELECT_ID;
  select.name = FORM_SELECT_ID;
  row.append(label, select);
  return { row, select };
}


/** Creates the website connection status row */
function createConnectionRow() {
  const row = el("div", ROW_CLASS);
  const label = el("span", LABEL_CLASS, "Connection");
  const container = el("div");
  const status = el("div", STATUS_CLASS, "No configuration loaded");
  const button = el("button", "form-button", "Connect");
  status.id = CONNECTION_STATUS_ID;
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  button.type = "button";
  button.hidden = true;
  container.append(status, button);
  row.append(label, container);
  return { row, status, button };
}


/** Creates a dropdown option */
function createOption(value, label) {
  const option = el("option", "", label);
  option.value = value;
  return option;
}


/** Populates the form dropdown from the active configuration */
function populateForms(select) {
  clearHost(select);
  if (!hasWebsiteConfig()) {
    select.appendChild(createOption("", "Select a form"));
    select.disabled = true;
    return;
  }
  const forms = getForms();
  if (forms.length > 1) {
    select.appendChild(createOption("", "Select a form"));
  }
  for (const form of forms) {
    select.appendChild(createOption(form.id, form.name));
  }
  if (forms.length === 1) {
    select.value = forms[0].id;
  }
}


// CONNECTION
/** Updates the connection status text and colour */
function updateConnectionStatus(status, message, type) {
  status.className = STATUS_CLASS;
  status.classList.add(type);
  status.textContent = message;
}


/** Checks whether the target tab matches the active configuration */
function matchesWebsite(targetTab) {
  if (
    !hasWebsiteConfig() ||
    !targetTab ||
    !Number.isInteger(targetTab.id) ||
    !targetTab.url
  ) {
    return false;
  }
  try {
    const config = getWebsiteConfig();
    const targetUrl = new URL(targetTab.url);
    const configuredUrl = new URL(config.url);
    const targetPath = targetUrl.pathname.replace(/\/+$/, "");
    const configuredPath = configuredUrl.pathname.replace(/\/+$/, "");
    return targetUrl.origin === configuredUrl.origin &&
      targetPath === configuredPath &&
      (!configuredUrl.hash || targetUrl.hash === configuredUrl.hash);
  } catch {
    return false;
  }
}


/** Returns the browser permission required by the configuration */
function getWebsitePermission() {
  const config = getWebsiteConfig();
  const origin = new URL(config.url).origin;
  return {
    origins: [`${origin}/*`]
  };
}


/** Sends a message to the extension background script */
async function sendBackgroundMessage(message) {
  const response = await EXTENSION.runtime.sendMessage(message);
  if (!response) {
    throw new Error("No response received from the extension.");
  }
  if (!response.success) {
    throw new Error(response.error || "Extension operation failed.");
  }
  return response;
}


// PANE
/** Builds the configuration selection pane */
export function buildWebsiteSelectionPane(settings = {}, api) {
  const { events, state } = api;
  const host = el("section", PANE_CLASS);
  const grid = el("div", GRID_CLASS);
  const configControl = createFileRow(
    CONFIG_INPUT_ID,
    "Website Config",
    "Load Configuration"
  );
  const lookupControl = createFileRow(
    LOOKUP_INPUT_ID,
    "Lookup Folder",
    "Select Lookup Folder",
    true
  );
  const formControl = createFormRow();
  const connectionControl = createConnectionRow();
  const configInput = configControl.input;
  const configButton = configControl.button;
  const configStatus = configControl.status;
  const lookupInput = lookupControl.input;
  const lookupButton = lookupControl.button;
  const lookupStatus = lookupControl.status;
  const formSelect = formControl.select;
  const connectionStatus = connectionControl.status;
  const connectButton = connectionControl.button;
  let loading = false;
  let connecting = false;
  let destroyed = false;
  renderHostTitle(host, settings.title || "Configuration");
  grid.append(
    configControl.row,
    lookupControl.row,
    formControl.row,
    connectionControl.row
  );
  host.appendChild(grid);

  // CONTROLS
  /** Updates control availability and lookup folder visibility */
  function updateControls() {
    const running = state.get("workflowRunning") === true;
    const busy = running || loading || connecting;
    const configured = hasWebsiteConfig();
    const connected = Number.isInteger(state.get("tabId"));
    const requiresLookup = configured && getForms().some(
      (form) => form.sections.some(
        (section) => section.fields.some(
          (field) => field.type === "lookup"
        )
      )
    );
    configButton.disabled = busy;
    configInput.disabled = busy;
    lookupControl.row.hidden = !requiresLookup;
    lookupButton.disabled = busy || !requiresLookup;
    lookupInput.disabled = busy || !requiresLookup;
    formSelect.disabled = busy || !configured || !connected;
    connectButton.disabled = busy || !configured;
    connectButton.hidden = !configured || connected || busy;
  }


  // CONNECTION
  /** Clears the currently associated target tab */
  function clearTargetTab() {
    state.set("tabId", null);
    state.set("targetTab", null);
  }


  /** Updates the connection status */
  function refreshConnection() {
    if (loading || connecting || destroyed) return;
    if (!hasWebsiteConfig()) {
      state.set("tabId", null);
      updateConnectionStatus(
        connectionStatus,
        "No configuration loaded",
        "disconnected"
      );
      return;
    }
    const targetTab = state.get("targetTab");
    if (!matchesWebsite(targetTab)) {
      state.set("tabId", null);
      updateConnectionStatus(
        connectionStatus,
        "Not connected",
        "disconnected"
      );
      return;
    }
    const config = getWebsiteConfig();
    const name = config.name || new URL(config.url).hostname;
    state.set("tabId", targetTab.id);
    updateConnectionStatus(
      connectionStatus,
      `Connected to ${name}`,
      "connected"
    );
  }


  /** Disconnects the currently associated website */
  async function disconnectWebsite() {
    clearTargetTab();
    await sendBackgroundMessage({
      type: "target:disconnect"
    });
  }


  /** Opens and connects to the configured website */
  async function connectWebsite(requestPermission = false) {
    if (
      !hasWebsiteConfig() ||
      connecting ||
      destroyed
    ) {
      return;
    }
    connecting = true;
    clearTargetTab();
    updateControls();
    updateConnectionStatus(
      connectionStatus,
      "Connecting...",
      "disconnected"
    );
    try {
      const permission = getWebsitePermission();
      const granted = requestPermission
        ? await EXTENSION.permissions.request(permission)
        : await EXTENSION.permissions.contains(permission);
      if (!granted) {
        updateConnectionStatus(
          connectionStatus,
          "Website access required. Click Connect.",
          "disconnected"
        );
        return;
      }
      const response = await sendBackgroundMessage({
        type: "target:connect",
        websiteConfig: getWebsiteConfig()
      });
      if (destroyed) return;
      if (!matchesWebsite(response.targetTab)) {
        throw new Error("The connected tab does not match the configuration.");
      }
      state.set("targetTab", response.targetTab);
      state.set("tabId", response.targetTab.id);
      connecting = false;
      refreshConnection();
      updateSelection();
    } catch (error) {
      if (destroyed) return;
      clearTargetTab();
      updateConnectionStatus(
        connectionStatus,
        error.message,
        "disconnected"
      );
    } finally {
      connecting = false;
      if (!destroyed) {
        updateControls();
      }
    }
  }


  // SELECTION
  /** Updates the shared form selection */
  function updateSelection() {
    const formId = formSelect.value || null;
    state.set("formId", formId);
    events.emit("form:changed", {
      formId
    });
  }


  /** Opens the local JSON configuration selector */
  function onConfigClick() {
    configInput.value = "";
    configInput.click();
  }


  /** Loads the selected configuration and connects to its website */
  async function onConfigChange() {
    const file = configInput.files?.[0];
    if (!file || destroyed) return;
    loading = true;
    updateControls();
    updateConnectionStatus(
      connectionStatus,
      "Loading configuration...",
      "disconnected"
    );
    try {
      await disconnectWebsite();
      clearWebsiteConfig();
      populateForms(formSelect);
      updateSelection();
      configStatus.textContent = "Loading...";
      lookupStatus.textContent = "Not selected";
      lookupInput.value = "";
      await loadWebsiteConfig(file);
      if (destroyed) return;
      configStatus.textContent = getConfigurationName();
      populateForms(formSelect);
      events.emit("configuration:changed", {
        configuration: getWebsiteConfig()
      });
      loading = false;
      await connectWebsite();
    } catch (error) {
      if (destroyed) return;
      clearWebsiteConfig();
      clearTargetTab();
      populateForms(formSelect);
      updateSelection();
      configStatus.textContent = "No configuration loaded";
      lookupStatus.textContent = "Not selected";
      updateConnectionStatus(
        connectionStatus,
        error.message,
        "disconnected"
      );
    } finally {
      loading = false;
      if (!destroyed) {
        updateControls();
      }
    }
  }


  /** Opens the local lookup folder selector */
  function onLookupClick() {
    lookupInput.value = "";
    lookupInput.click();
  }


  /** Registers the selected local CSV lookup files */
  function onLookupChange() {
    const files = Array.from(lookupInput.files || []);
    if (files.length === 0 || destroyed) return;
    try {
      const count = loadLookupFiles(files);
      const relativePath = files[0].webkitRelativePath || "";
      const folderName = relativePath.split("/")[0] || "Local folder";
      lookupStatus.textContent =
        `${folderName} (${count} CSV files)`;
      events.emit("lookup:changed", {
        count
      });
      updateSelection();
    } catch (error) {
      lookupStatus.textContent = error.message;
    }
  }


  /** Requests website permission and establishes the connection */
  function onConnectClick() {
    return connectWebsite(true);
  }


  /** Updates the selected form */
  function onFormChange() {
    updateSelection();
  }


  /** Updates the connection when the target browser tab changes */
  function onTargetTabChange() {
    refreshConnection();
    updateControls();
  }


  /** Updates control availability when a workflow changes */
  function onWorkflowChange() {
    updateControls();
  }


  // INITIALISE
  /** Initialises the configuration selection controls */
  function initialiseSelection() {
    populateForms(formSelect);
    if (hasWebsiteConfig()) {
      configStatus.textContent = getConfigurationName();
      const savedFormId = state.get("formId");
      if (
        savedFormId &&
        Array.from(formSelect.options).some(
          (option) => option.value === savedFormId
        )
      ) {
        formSelect.value = savedFormId;
      }
    }
    refreshConnection();
    updateSelection();
    updateControls();
  }


  // EVENTS
  configButton.addEventListener("click", onConfigClick);
  configInput.addEventListener("change", onConfigChange);
  lookupButton.addEventListener("click", onLookupClick);
  lookupInput.addEventListener("change", onLookupChange);
  connectButton.addEventListener("click", onConnectClick);
  formSelect.addEventListener("change", onFormChange);
  const offTargetTab = events.on(
    "state:changed:targetTab",
    onTargetTabChange
  );
  const offWorkflow = events.on(
    "state:changed:workflowRunning",
    onWorkflowChange
  );
  initialiseSelection();


  // CLEANUP
  /** Removes control listeners and event subscriptions */
  function destroy() {
    destroyed = true;
    configButton.removeEventListener("click", onConfigClick);
    configInput.removeEventListener("change", onConfigChange);
    lookupButton.removeEventListener("click", onLookupClick);
    lookupInput.removeEventListener("change", onLookupChange);
    connectButton.removeEventListener("click", onConnectClick);
    formSelect.removeEventListener("change", onFormChange);
    offTargetTab();
    offWorkflow();
  }

  return { node: host, destroy };
}