// IMPORTS
import {
  el,
  renderHostTitle,
  sendBackgroundMessage as send
} from "../core/helpers.js";
import {
  loadWebsiteConfig,
  clearWebsiteConfig,
  hasWebsiteConfig,
  getWebsiteConfig,
  getConfigurationName,
  getForms,
  getLookupFile,
  getLookupSettings,
  loadLookupFiles,
  hasLookupFiles
} from "../core/configManager.js";
import {
  loadWebsiteSettings,
  saveWebsiteSettings,
  removeWebsiteSettings,
  isStorageUnlocked,
  lockStorage
} from "../core/storageManager.js";
import {
  ensureStorageUnlocked,
  managePassword
} from "./passwordPane.js";

// CONSTANTS
const PREFIX = "remembered_website:";
const HEADER = "webformfiller:v1:header";
const SESSION_KEY = "webformfiller:v1:key";


// BUILD
/** Creates a standard application button */
function button(text) {
  const node = el("button", "form-button", text);
  node.type = "button";
  return node;
}


/** Creates a labelled configuration row */
function row(title, id, ...children) {
  const node = el("div", "form-row");
  const label = el(id ? "label" : "span", "form-label", title);
  const group = el("div", "file-selection");
  if (id) label.htmlFor = id;
  group.append(...children);
  node.append(label, group);
  return node;
}


/** Creates a local file or folder selection row */
function fileRow(id, title, caption, folder = false) {
  const input = el("input");
  const pick = button(caption);
  const status = el("div", "connection-status", "Not selected");
  input.type = "file";
  input.hidden = true;
  input.id = id;
  if (folder) {
    input.multiple = true;
    input.setAttribute("webkitdirectory", "");
  } else {
    input.accept = ".json,application/json";
  }
  pick.onclick = () => input.click();
  return {
    input,
    pick,
    status,
    node: row(title, id, pick, input, status)
  };
}


// PANE
/** Builds the website configuration and selection pane */
export function buildWebsiteSelectionPane(settings = {}, api) {
  const { events, state } = api;
  const host = el("section", "pane pane-host--website-selection");
  const grid = el("div", "form-grid");
  const json = fileRow(
    "config-input",
    "Website Config",
    "Load Configuration"
  );
  const csv = fileRow(
    "lookup-input",
    "Lookup Folder",
    "Select Lookup Folder",
    true
  );
  const select = el("select", "form-select");
  const selected = el("div", "connection-status");
  const remember = el("input");
  const manage = button("Manage Password");
  const lock = button("Lock");
  const retry = button("Unlock");
  const note = el("div", "connection-status");
  const connect = button("Connect");
  const status = el("div", "connection-status");
  select.id = select.name = "form-select";
  remember.type = "checkbox";
  remember.id = "remember-config";
  status.id = "connection-status";
  for (const item of [note, selected, status]) {
    item.setAttribute("role", "status");
  }
  renderHostTitle(host, settings.title || "Configuration");
  const formRow = row("Form", select.id, select, selected);
  grid.append(
    json.node,
    csv.node,
    row("Configuration Lock", "", lock, retry, note),
    row("Master Password", "", manage),
    formRow,
    row("Connection", "", status, connect),
    row("Remember Config", remember.id, remember)
  );
  host.appendChild(grid);
  let busy = false;
  let destroyed = false;
  let unlocked = false;
  let saved = false;
  let restored = false;
  let pendingLookup = false;
  let restoreUrl = null;
  let version = 0;
  let refreshId = 0;

  // CONTROLS
  /** Checks for lookup fields across all forms */
  function needsLookups() {
    return hasWebsiteConfig() && getForms().some(
      form => form.sections.some(
        section => section.fields.some(field => field.type === "lookup")
      )
    );
  }


  /** Updates control availability and lookup visibility */
  function controls() {
    const disabled = busy || !!state.get("workflowRunning");
    const ready = hasWebsiteConfig();
    const connected = Number.isInteger(state.get("tabId"));
    const lookup = needsLookups();
    json.input.disabled = json.pick.disabled = disabled;
    csv.node.hidden = !lookup;
    csv.input.disabled = csv.pick.disabled = disabled || !lookup;
    const locked = Boolean(restoreUrl) && !ready;
    remember.checked = saved || locked;
    remember.disabled = disabled || !ready;
    manage.disabled = disabled || !unlocked;
    lock.hidden = locked;
    lock.disabled = disabled || !unlocked;
    retry.hidden = !locked;
    retry.disabled = disabled || !locked;
    note.textContent = locked
      ? "Configuration locked"
      : !ready
        ? "No configuration loaded"
        : !saved
          ? "Configuration not remembered"
          : restored
            ? "Restored from encrypted storage"
            : "Saved to encrypted storage";
    if (pendingLookup) {
      note.textContent = "Select a lookup folder to update the saved configuration.";
    }
    select.disabled = disabled || !connected || !ready;
    connect.hidden = !ready || connected;
    connect.disabled = disabled;
  }


  /** Updates the selected form and shared application state */
  function selection() {
    const formId = select.value || null;
    const form = hasWebsiteConfig() &&
      getForms().find(item => item.id === formId);
    selected.textContent = form
      ? form.name + " selected"
      : "Not selected";
    state.set("formId", formId);
    events.emit("form:changed", {
      formId
    });
  }


  /** Displays the loaded configuration and available forms */
  function render(count = 0) {
    const config = hasWebsiteConfig()
      ? getWebsiteConfig()
      : null;
    const forms = config ? getForms() : [];
    json.status.textContent = config
      ? getConfigurationName()
      : "Not selected";
    csv.status.textContent = count
      ? count + " CSV file(s)"
      : "Not selected";
    formRow.hidden = forms.length < 2;
    select.replaceChildren();
    if (forms.length !== 1) {
      select.add(new Option("Select a form", ""));
    }
    for (const form of forms) {
      select.add(new Option(form.name, form.id));
    }
    events.emit("configuration:changed", {
      configuration: config
    });
    if (count) {
      events.emit("lookup:changed", {
        count
      });
    }
    selection();
  }


  /** Updates the current website connection status */
  function connection() {
    const tab = state.get("targetTab");
    const ready = hasWebsiteConfig();
    const ok = ready && Number.isInteger(tab?.id);
    state.set("tabId", ok ? tab.id : null);
    status.className = "connection-status " +
      (ok ? "connected" : "disconnected");
    status.textContent = ok
      ? "Connected to " + new URL(tab.url).hostname
      : ready
        ? "Not connected"
        : "No configuration loaded";
    controls();
  }


  /** Runs an operation while preventing conflicting user actions */
  async function run(action) {
    if (busy || destroyed || state.get("workflowRunning")) return;
    const current = version;
    busy = true;
    refreshId++;
    controls();
    try {
      await action(() => !destroyed && version === current);
    } catch (error) {
      if (!destroyed && current === version) {
        events.emit("status:changed", {
          message: error.message,
          type: "error"
        });
      }
    } finally {
      busy = false;
      if (!destroyed) controls();
    }
  }


  // CONNECTION
  /** Establishes an automatic or manually authorised website connection */
  async function attach(active, automatic, request = false) {
    const websiteConfig = getWebsiteConfig();
    const site = new URL(websiteConfig.url).origin;
    const permission = {
      origins: [site + "/*"]
    };
    const granted = request
      ? await browser.permissions.request(permission)
      : await browser.permissions.contains(permission);
    if (!active()) return;
    if (!granted) {
      status.textContent = "Website access required. Click Connect.";
      return;
    }
    const response = await send({
      type: "target:connect",
      websiteConfig,
      automatic
    });
    if (!active()) return;
    state.set("targetTab", response.targetTab || null);
    if (!response.targetTab) {
      status.textContent = "Click Connect to open the configured page.";
    }
  }


  /** Refreshes the website connection using background validation */
  async function refresh() {
    if (
      busy ||
      destroyed ||
      !hasWebsiteConfig() ||
      state.get("workflowRunning")
    ) {
      return;
    }
    const id = ++refreshId;
    try {
      const response = await send({
        type: "target:get"
      });
      if (id === refreshId) {
        state.set("targetTab", response.targetTab || null);
      }
    } catch (error) {
      if (id !== refreshId) return;
      state.set("targetTab", null);
      status.textContent = error.message;
    }
  }


  // REMEMBERED SETTINGS
  /** Encrypts or removes the current website configuration and lookups */
  async function persist(active, enable) {
    const url = getWebsiteConfig().url;
    if (!await ensureStorageUnlocked(enable) || !active()) return;
    unlocked = true;
    if (enable) {
      await saveWebsiteSettings(url, hasLookupFiles());
    } else {
      await removeWebsiteSettings(url);
    }
    if (!active()) return;
    pendingLookup = false;
    saved = enable;
    restored = false;
  }


  /** Collects the active CSV files before replacing a configuration */
  function currentLookups() {
    const files = new Set();
    for (const form of getForms()) {
      for (const section of form.sections) {
        for (const field of section.fields) {
          if (field.type !== "lookup") continue;
          files.add(getLookupFile(getLookupSettings(field).source));
        }
      }
    }
    return Array.from(files);
  }


  /** Loads a manually selected or automatically restored configuration */
  async function load(active, file, files = [], automatic = false) {
    const previous = !automatic && hasWebsiteConfig()
      ? new URL(getWebsiteConfig().url).origin
      : null;
    const existing = previous && hasLookupFiles() ? currentLookups() : [];
    await send({
      type: "target:disconnect"
    });
    if (!active()) return;
    state.set("targetTab", null);
    const config = await loadWebsiteConfig(file, files);
    if (!active()) {
      clearWebsiteConfig();
      return;
    }
    const sameSite = previous === new URL(config.url).origin;
    const rememberSite = sameSite && saved;
    let count = files.length;
    if (sameSite && existing.length) {
      try {
        count = loadLookupFiles(existing);
      } catch (error) {
        events.emit("status:changed", {
          message: error.message + " Select the lookup folder again.",
          type: "warning"
        });
      }
    }
    restoreUrl = null;
    pendingLookup = rememberSite && !count && needsLookups();
    saved = automatic || pendingLookup;
    restored = automatic;
    render(count);
    if (rememberSite && !pendingLookup) {
      await persist(active, true);
    }
    if (active()) {
      await attach(active, automatic);
    }
  }


  /** Unlocks and restores a remembered website configuration */
  async function restore(active) {
    const url = restoreUrl;
    if (!url || !await ensureStorageUnlocked() || !active()) {
      return;
    }
    unlocked = true;
    const data = await loadWebsiteSettings(url);
    if (!active()) return;
    if (!data) {
      restoreUrl = null;
      return;
    }
    await load(
      active,
      data.configFile,
      data.lookupFiles,
      true
    );
  }


  /** Detects the originating website and checks for remembered settings */
  async function initialise(active) {
    await send({
      type: "target:disconnect"
    });
    const { sourceTab } = await send({
      type: "source:get"
    });
    const open = await isStorageUnlocked();
    if (!active()) return;
    unlocked = open;
    if (!sourceTab) return;
    const key = PREFIX + new URL(sourceTab.url).origin;
    const stored = await browser.storage.local.get(key);
    if (!active() || stored[key] === undefined) return;
    restoreUrl = sourceTab.url;
    await restore(active);
  }


  /** Clears loaded configuration and lookup data when locked or reset */
  function clearLocked(reset = false) {
    if (destroyed) return;
    version++;
    refreshId++;
    if (reset) restoreUrl = null;
    if (!reset && saved && hasWebsiteConfig()) {
      restoreUrl = getWebsiteConfig().url;
    }
    unlocked = saved = restored = pendingLookup = false;
    json.input.value = csv.input.value = "";
    clearWebsiteConfig();
    state.set("targetTab", null);
    render();
    controls();
    send({
      type: "target:disconnect"
    }).catch(error => {
      events.emit("status:changed", {
        message: error.message,
        type: "error"
      });
    });
  }


  /** Responds to password resets and encryption key changes across tabs */
  function storageChanged(changes, area) {
    if (
      area === "local" &&
      changes[HEADER] &&
      changes[HEADER].newValue === undefined
    ) {
      clearLocked(true);
      return;
    }
    if (area !== "session" || !changes[SESSION_KEY]) return;
    if (!changes[SESSION_KEY].newValue) {
      clearLocked();
    } else {
      unlocked = true;
      controls();
    }
  }


  // EVENTS
  /** Loads a manually selected JSON configuration */
  json.input.onchange = () => {
    const file = json.input.files?.[0];
    json.input.value = "";
    if (file) {
      run(active => load(active, file));
    }
  };


  /** Loads lookup files and updates remembered data when enabled */
  csv.input.onchange = () => {
    const files = Array.from(csv.input.files || []);
    csv.input.value = "";
    if (!files.length) return;
    run(async active => {
      const count = loadLookupFiles(files);
      csv.status.textContent = count + " CSV file(s)";
      events.emit("lookup:changed", {
        count
      });
      selection();
      if (saved) {
        await persist(active, true);
      }
    });
  };


  /** Enables or disables remembered settings */
  remember.onchange = () => {
    const enable = remember.checked;
    run(active => persist(active, enable));
  };


  /** Opens password and recovery key management */
  manage.onclick = () => run(async active => {
    const changed = await managePassword();
    if (active() && changed) {
      events.emit("status:changed", {
        message: "Password settings updated.",
        type: "success"
      });
    }
  });


  /** Locks encrypted settings for the browser session */
  lock.onclick = () => run(async active => {
    if (!window.confirm(
      "Lock all Web Form Filler tabs? Unsaved form entries will be cleared."
    )) return;
    await lockStorage();
    if (active()) clearLocked();
  });


  /** Restores previously locked settings */
  retry.onclick = () => run(restore);


  /** Requests website permission and manually connects */
  connect.onclick = () => run(
    active => attach(active, false, true)
  );


  /** Updates the selected form */
  select.onchange = selection;


  /** Updates the connection when the target tab changes */
  const offTab = events.on(
    "state:changed:targetTab",
    connection
  );


  /** Updates controls when a workflow starts or finishes */
  const offWorkflow = events.on(
    "state:changed:workflowRunning",
    () => {
      refreshId++;
      controls();
      if (!state.get("workflowRunning")) {
        refresh();
      }
    }
  );


  /** Refreshes the connection when the website changes */
  function updated(id, change) {
    if (
      id === state.get("tabId") &&
      (change.url || change.status === "complete")
    ) {
      refresh();
    }
  }


  // INITIALISE
  browser.tabs.onUpdated.addListener(updated);
  browser.permissions.onRemoved.addListener(refresh);
  browser.storage.onChanged.addListener(storageChanged);
  connection();
  render();
  run(initialise);


  // CLEANUP
  /** Removes control listeners and application subscriptions */
  function destroy() {
    destroyed = true;
    refreshId++;
    offTab();
    offWorkflow();
    browser.tabs.onUpdated.removeListener(updated);
    browser.permissions.onRemoved.removeListener(refresh);
    browser.storage.onChanged.removeListener(storageChanged);
    json.input.onchange = null;
    csv.input.onchange = null;
    select.onchange = null;
    remember.onchange = null;
    json.pick.onclick = null;
    csv.pick.onclick = null;
    manage.onclick = null;
    lock.onclick = null;
    retry.onclick = null;
    connect.onclick = null;
  }

  return { node: host, destroy };
}