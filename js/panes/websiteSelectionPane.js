// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";
import {
  clearWebsiteConfig,
  hasWebsiteConfig,
  getWebsiteConfig,
  getConfigurationName,
  getForms,
  loadLookupFiles
} from "../core/configManager.js";
import {
  AUTO_LOCK,
  getAutoLockMinutes,
  setAutoLockMinutes,
  isStorageUnlocked,
  lockStorage
} from "../core/storageManager.js";
import {
  connectWebsite,
  detectRememberedWebsite,
  disconnectWebsite,
  getConnectedWebsite,
  loadWebsite,
  needsLookups,
  rememberWebsite,
  restoreWebsite
} from "../core/websiteManager.js";
import {
  ensureStorageUnlocked,
  managePassword
} from "./passwordPane.js";

// CONSTANTS
const {
  BROWSER_SETTINGS,
  BUTTON_LABELS,
  CONFIRMATION_MESSAGES,
  CSS_CLASSES,
  DOM_IDS,
  EVENTS,
  FIELD_TYPES,
  FORM_LABELS,
  STATE_EVENTS,
  STATE_KEYS,
  STATUS_MESSAGES,
  STATUS_TYPES,
  STORAGE
} = globalThis.WebFormFillerConstants;


// BUILD
/** Creates a standard application button */
function button(text) {
  const node = el("button", CSS_CLASSES.FORM_BUTTON, text);
  node.type = "button";
  return node;
}


/** Creates a labelled configuration row */
function row(title, id, ...children) {
  const node = el("div", CSS_CLASSES.FORM_ROW);
  const label = el(id ? "label" : "span", CSS_CLASSES.FORM_LABEL, title);
  const group = el("div", CSS_CLASSES.FILE_SELECTION);
  if (id) label.htmlFor = id;
  group.append(...children);
  node.append(label, group);
  return node;
}


/** Creates a local file or folder selection row */
function fileRow(id, title, caption, folder = false) {
  const input = el("input");
  const pick = button(caption);
  const status = el("div", CSS_CLASSES.CONNECTION_STATUS, FORM_LABELS.NOT_SELECTED);
  input.type = FIELD_TYPES.FILE;
  input.hidden = true;
  input.id = id;
  if (folder) {
    input.multiple = true;
    input.setAttribute("webkitdirectory", "");
  } else {
    input.accept = BROWSER_SETTINGS.CONFIG_FILE_ACCEPT;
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
  const host = el("section", CSS_CLASSES.WEBSITE_SELECTION_PANE);
  const grid = el("div", CSS_CLASSES.FORM_GRID);
  const json = fileRow(
    DOM_IDS.CONFIG_INPUT,
    FORM_LABELS.WEBSITE_CONFIG,
    BUTTON_LABELS.LOAD_CONFIGURATION
  );
  const csv = fileRow(
    DOM_IDS.LOOKUP_INPUT,
    FORM_LABELS.LOOKUP_FOLDER,
    BUTTON_LABELS.SELECT_LOOKUP_FOLDER,
    true
  );
  const select = el("select", CSS_CLASSES.FORM_SELECT);
  const selected = el("div", CSS_CLASSES.CONNECTION_STATUS);
  const remember = el("input");
  const manage = button(BUTTON_LABELS.MANAGE_PASSWORD);
  const lock = button(BUTTON_LABELS.LOCK);
  const retry = button(BUTTON_LABELS.UNLOCK);
  const autoLock = el("select", CSS_CLASSES.FORM_SELECT);
  autoLock.id = autoLock.name = "auto-lock-minutes";
  for (const option of AUTO_LOCK.OPTIONS) {
    autoLock.add(new Option(option.label, String(option.minutes)));
  }
  autoLock.value = String(AUTO_LOCK.DEFAULT);
  const note = el("div", CSS_CLASSES.CONNECTION_STATUS);
  const connect = button(BUTTON_LABELS.CONNECT);
  const status = el("div", CSS_CLASSES.CONNECTION_STATUS);
  select.id = select.name = DOM_IDS.FORM_SELECT;
  remember.type = FIELD_TYPES.CHECKBOX;
  remember.id = DOM_IDS.REMEMBER_CONFIG;
  status.id = DOM_IDS.CONNECTION_STATUS;
  for (const item of [note, selected, status]) {
    item.setAttribute("role", "status");
  }
  renderHostTitle(host, settings.title || FORM_LABELS.CONFIGURATION_PANE_TITLE);
  const formRow = row(FORM_LABELS.FORM, select.id, select, selected);
  grid.append(
    json.node,
    csv.node,
    row(FORM_LABELS.CONFIGURATION_LOCK, "", lock, retry, note),
    row("Auto-lock", autoLock.id, autoLock),
    row(FORM_LABELS.MASTER_PASSWORD, "", manage),
    formRow,
    row(FORM_LABELS.CONNECTION, "", status, connect),
    row(FORM_LABELS.REMEMBER_CONFIG, remember.id, remember)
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
  let preferenceId = 0;
  let preferenceReady = false;


  // CONTROLS
  /** Updates control availability and lookup visibility */
  function controls() {
    const disabled = busy || !!state.get(STATE_KEYS.WORKFLOW_RUNNING);
    const ready = hasWebsiteConfig();
    const connected = Number.isInteger(state.get(STATE_KEYS.TAB_ID));
    const lookup = needsLookups();
    json.input.disabled = json.pick.disabled = disabled;
    csv.node.hidden = !lookup;
    csv.input.disabled = csv.pick.disabled = disabled || !lookup;
    const locked = Boolean(restoreUrl) && !ready;
    remember.checked = saved || locked;
    remember.disabled = disabled || !ready;
    autoLock.disabled = disabled || !preferenceReady;
    manage.disabled = disabled || !unlocked;
    lock.hidden = locked;
    lock.disabled = disabled || !unlocked;
    retry.hidden = !locked;
    retry.disabled = disabled || !locked;
    note.textContent = locked
      ? STATUS_MESSAGES.CONFIGURATION_LOCKED
      : !ready
        ? STATUS_MESSAGES.NO_CONFIGURATION
        : !saved
          ? STATUS_MESSAGES.CONFIGURATION_NOT_REMEMBERED
          : restored
            ? STATUS_MESSAGES.CONFIGURATION_RESTORED
            : STATUS_MESSAGES.CONFIG_SAVED;
    if (pendingLookup) {
      note.textContent = STATUS_MESSAGES.LOOKUP_UPDATE_REQUIRED;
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
      ? STATUS_MESSAGES.FORM_SELECTED(form.name)
      : FORM_LABELS.NOT_SELECTED;
    state.set(STATE_KEYS.FORM_ID, formId);
    events.emit(EVENTS.FORM_CHANGED, {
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
      : FORM_LABELS.NOT_SELECTED;
    csv.status.textContent = count
      ? STATUS_MESSAGES.CSV_FILE_COUNT(count)
      : FORM_LABELS.NOT_SELECTED;
    formRow.hidden = forms.length < 2;
    select.replaceChildren();
    if (forms.length !== 1) {
      select.add(new Option(FORM_LABELS.SELECT_FORM, ""));
    }
    for (const form of forms) {
      select.add(new Option(form.name, form.id));
    }
    events.emit(EVENTS.CONFIGURATION_CHANGED, {
      configuration: config
    });
    if (count) {
      events.emit(EVENTS.LOOKUP_CHANGED, {
        count
      });
    }
    selection();
  }


  /** Updates the current website connection status */
  function connection() {
    const tab = state.get(STATE_KEYS.TARGET_TAB);
    const ready = hasWebsiteConfig();
    const ok = ready && Number.isInteger(tab?.id);
    state.set(STATE_KEYS.TAB_ID, ok ? tab.id : null);
    status.className = CSS_CLASSES.CONNECTION_STATUS + " " +
      (ok ? CSS_CLASSES.CONNECTED : CSS_CLASSES.DISCONNECTED);
    status.textContent = ok
      ? STATUS_MESSAGES.CONNECTED_TO(new URL(tab.url).hostname)
      : ready
        ? STATUS_MESSAGES.NOT_CONNECTED
        : STATUS_MESSAGES.NO_CONFIGURATION;
    controls();
  }


  /** Runs an operation while preventing conflicting user actions */
  async function run(action) {
    if (busy || destroyed || state.get(STATE_KEYS.WORKFLOW_RUNNING)) return;
    const current = version;
    busy = true;
    refreshId++;
    controls();
    try {
      await action(() => !destroyed && version === current);
    } catch (error) {
      if (!destroyed && current === version) {
        events.emit(EVENTS.STATUS_CHANGED, {
          message: error.message,
          type: STATUS_TYPES.ERROR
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
    const result = await connectWebsite(active, { automatic, request });
    if (!active() || !result) return;
    if (!result.granted) {
      status.textContent = STATUS_MESSAGES.WEBSITE_ACCESS_REQUIRED;
      return;
    }
    state.set(STATE_KEYS.TARGET_TAB, result.targetTab);
    if (!result.targetTab) {
      status.textContent = STATUS_MESSAGES.OPEN_CONFIGURED_PAGE;
    }
  }


  /** Refreshes the website connection using background validation */
  async function refresh() {
    if (
      busy ||
      destroyed ||
      !hasWebsiteConfig() ||
      state.get(STATE_KEYS.WORKFLOW_RUNNING)
    ) {
      return;
    }
    const id = ++refreshId;
    try {
      const tab = await getConnectedWebsite();
      if (id === refreshId) {
        state.set(STATE_KEYS.TARGET_TAB, tab);
      }
    } catch (error) {
      if (id !== refreshId) return;
      state.set(STATE_KEYS.TARGET_TAB, null);
      status.textContent = error.message;
    }
  }


  // AUTOMATIC LOCKING
  /** Reads the latest preference without allowing older requests to overwrite it */
  async function refreshAutoLock() {
    const id = ++preferenceId;
    try {
      const minutes = await getAutoLockMinutes();
      if (destroyed || id !== preferenceId) return;
      autoLock.value = String(minutes);
      preferenceReady = true;
    } catch (error) {
      if (destroyed || id !== preferenceId) return;
      preferenceReady = false;
      autoLock.selectedIndex = -1;
      events.emit(EVENTS.STATUS_CHANGED, {
        message: error.message,
        type: STATUS_TYPES.ERROR
      });
    }
    controls();
  }


  /** Saves the selected timeout and restores the saved value if writing fails */
  async function saveAutoLock() {
    const minutes = Number(autoLock.value);
    try {
      await setAutoLockMinutes(minutes);
    } finally {
      if (!destroyed) await refreshAutoLock();
    }
  }


  // REMEMBERED SETTINGS
  /** Encrypts or removes the current website configuration and lookups */
  async function persist(active, enable) {
    if (!await ensureStorageUnlocked(enable) || !active()) return;
    unlocked = true;
    await rememberWebsite(enable);
    if (!active()) return;
    pendingLookup = false;
    saved = enable;
    restored = false;
  }


  /** Displays the loaded configuration and updates its connection */
  async function displayWebsite(active, result, automatic) {
    const { sameSite, count, warning } = result;
    const rememberSite = sameSite && saved;
    if (warning) {
      events.emit(EVENTS.STATUS_CHANGED, {
        message: STATUS_MESSAGES.RESELECT_LOOKUP(warning),
        type: STATUS_TYPES.WARNING
      });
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


  /** Replaces the configuration selected by the user */
  async function load(active, file) {
    await disconnectWebsite();
    if (!active()) return;
    state.set(STATE_KEYS.TARGET_TAB, null);
    const result = await loadWebsite(active, file);
    if (active() && result) {
      await displayWebsite(active, result, false);
    }
  }


  /** Unlocks and restores a remembered website configuration */
  async function restore(active) {
    const url = restoreUrl;
    if (!url || !await ensureStorageUnlocked() || !active()) return;
    unlocked = true;
    const result = await restoreWebsite(active, url);
    if (!active()) return;
    if (!result) {
      restoreUrl = null;
      return;
    }
    await displayWebsite(active, result, true);
  }


  /** Detects the originating website and checks for remembered settings */
  async function initialise(active) {
    await disconnectWebsite();
    if (!active()) return;
    const open = await isStorageUnlocked();
    if (!active()) return;
    unlocked = open;
    const url = await detectRememberedWebsite();
    if (!active() || !url) return;
    restoreUrl = url;
    await restore(active);
  }


  // LOCKING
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
    state.set(STATE_KEYS.TARGET_TAB, null);
    render();
    controls();
    disconnectWebsite().catch(error => {
      events.emit(EVENTS.STATUS_CHANGED, {
        message: error.message,
        type: STATUS_TYPES.ERROR
      });
    });
  }


  /** Synchronises automatic locking, password resets and encryption keys across tabs */
  function storageChanged(changes, area) {
    if (destroyed) return;
    if (area === "local" && changes[AUTO_LOCK.PREFERENCE]) {
      refreshAutoLock();
    }
    if (
      area === "local" &&
      changes[STORAGE.HEADER] &&
      changes[STORAGE.HEADER].newValue === undefined
    ) {
      clearLocked(true);
      return;
    }
    if (area !== "session" || !changes[STORAGE.SESSION_KEY]) return;
    if (!changes[STORAGE.SESSION_KEY].newValue) {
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
      csv.status.textContent = STATUS_MESSAGES.CSV_FILE_COUNT(count);
      events.emit(EVENTS.LOOKUP_CHANGED, {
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


  /** Saves the selected automatic locking interval */
  autoLock.onchange = () => run(saveAutoLock);


  /** Opens password and recovery key management */
  manage.onclick = () => run(async active => {
    const changed = await managePassword();
    if (active() && changed) {
      events.emit(EVENTS.STATUS_CHANGED, {
        message: STATUS_MESSAGES.PASSWORD_UPDATED,
        type: STATUS_TYPES.SUCCESS
      });
    }
  });


  /** Locks encrypted settings for the browser session */
  lock.onclick = () => run(async active => {
    if (!window.confirm(
      CONFIRMATION_MESSAGES.LOCK_CONFIRM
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
    STATE_EVENTS.TARGET_TAB_CHANGED,
    connection
  );


  /** Updates controls when a workflow starts or finishes */
  const offWorkflow = events.on(
    STATE_EVENTS.WORKFLOW_RUNNING_CHANGED,
    () => {
      refreshId++;
      controls();
      if (!state.get(STATE_KEYS.WORKFLOW_RUNNING)) {
        refresh();
      }
    }
  );


  /** Refreshes the connection when the website changes */
  function updated(id, change) {
    if (
      id === state.get(STATE_KEYS.TAB_ID) &&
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
  refreshAutoLock();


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
    autoLock.onchange = null;
    json.pick.onclick = null;
    csv.pick.onclick = null;
    manage.onclick = null;
    lock.onclick = null;
    retry.onclick = null;
    connect.onclick = null;
  }


  // RESULT
  return { node: host, destroy };
}