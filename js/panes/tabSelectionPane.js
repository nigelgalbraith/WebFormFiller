// IMPORTS
import "../core/constants.js";
import { el, renderHostTitle } from "../core/helpers.js";

// CONSTANTS
const {
  BROWSER_SETTINGS,
  BUILDER_ACTIONS,
  BUILDER_LABELS,
  BUILDER_MESSAGES,
  BUILDER_SETTINGS,
  CSS_CLASSES,
  ERROR_MESSAGES,
  STATUS_MESSAGES
} = globalThis.WebFormFillerConstants;


// TABS
/** Returns only the website details required by the builder */
function describeTab(tab) {
  if (!Number.isInteger(tab.id) || !tab.url) return null;
  const url = new URL(tab.url);
  if (!BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(url.protocol)) return null;
  if (url.username || url.password) return null;
  return {
    id: tab.id,
    title: tab.title || url.hostname,
    url: url.href
  };
}


// BUILD
/** Creates a builder action button */
function actionButton(label, style) {
  const button = el("button", CSS_CLASSES.WORKFLOW_BUTTON, label);
  button.type = "button";
  button.classList.add(style);
  return button;
}


// PANE
/** Lists open website tabs and requests detection for the selected page */
export function buildTabSelectionPane(settings = {}, api) {
  const host = el("section", CSS_CLASSES.PANE);
  const grid = el("div", CSS_CLASSES.FORM_GRID);
  const row = el("div", CSS_CLASSES.FORM_ROW);
  const label = el("label", CSS_CLASSES.FORM_LABEL, BUILDER_LABELS.WEBSITE_TAB);
  const select = el("select", CSS_CLASSES.FORM_SELECT);
  const address = el("div", CSS_CLASSES.FIELD_DESCRIPTION);
  const actions = el("div", CSS_CLASSES.WORKFLOW_ACTIONS);
  const refresh = actionButton(BUILDER_ACTIONS.REFRESH, CSS_CLASSES.SECONDARY_BUTTON);
  const detect = actionButton(BUILDER_ACTIONS.DETECT, CSS_CLASSES.PRIMARY_BUTTON);
  const status = el("div", CSS_CLASSES.FIELD_DESCRIPTION);
  const tabs = new Map();
  let busy = false;
  let destroyed = false;
  let version = 0;
  select.id = label.htmlFor = BUILDER_SETTINGS.TAB_ID;
  status.setAttribute("role", "status");
  renderHostTitle(host, settings.title || BUILDER_LABELS.SELECT_WEBSITE);
  row.append(label, select);
  actions.append(refresh, detect);
  grid.append(row, address, actions, status);
  host.appendChild(grid);


  // SELECTION
  /** Returns the selected tab without changing the form filler's connection */
  function getSelectedTab() {
    return tabs.get(select.value) || null;
  }


  /** Updates the page address and available actions */
  function controls() {
    const tab = getSelectedTab();
    address.textContent = tab?.url || "";
    address.hidden = !tab;
    select.disabled = busy || !tabs.size;
    refresh.disabled = busy;
    detect.disabled = busy || !tab;
  }


  /** Refreshes the current window and preserves an unchanged selection */
  async function refreshTabs() {
    if (destroyed || busy) return;
    const previous = getSelectedTab();
    busy = true;
    controls();
    status.textContent = BUILDER_MESSAGES.LOADING;
    try {
      const open = await browser.tabs.query({ currentWindow: true });
      if (destroyed) return;
      tabs.clear();
      select.replaceChildren(new Option(BUILDER_LABELS.SELECT_TAB, ""));
      for (const item of open) {
        const tab = describeTab(item);
        if (!tab) continue;
        const id = String(tab.id);
        tabs.set(id, tab);
        const hostname = new URL(tab.url).hostname;
        select.add(new Option((item.index + 1) + ". " + tab.title + " — " + hostname, id));
      }
      if (previous && tabs.get(String(previous.id))?.url === previous.url) {
        select.value = String(previous.id);
      }
      status.textContent = tabs.size ? "" : BUILDER_MESSAGES.NO_TABS;
    } catch (error) {
      if (!destroyed) status.textContent = error.message;
    } finally {
      busy = false;
      if (!destroyed) controls();
    }
  }


  // DETECTION
  /** Requests access on click and discards results if the page changes */
  async function detectFields() {
    const tab = getSelectedTab();
    if (destroyed || busy || !tab) return;
    const current = version;
    const active = () => !destroyed && current === version;
    busy = true;
    controls();
    status.textContent = BUILDER_MESSAGES.DETECTING;
    try {
      const origin = new URL(tab.url).origin;
      const granted = await browser.permissions.request({
        origins: [origin + BROWSER_SETTINGS.HOST_PERMISSION_SUFFIX]
      });
      if (!active()) return;
      if (!granted) {
        status.textContent = ERROR_MESSAGES.WEBSITE_ACCESS_PERMISSION_HAS_NOT_BEEN_GRANTED;
        return;
      }
      const live = await browser.tabs.get(tab.id);
      if (!active()) return;
      if (live.url !== tab.url) {
        invalidate(ERROR_MESSAGES.THE_TARGET_PAGE_HAS_CHANGED);
        return;
      }
      // Switch to the website and restore the builder after detection
      const builder = await browser.tabs.getCurrent();
      if (!active()) return;
      let fields;
      try {
        const website = await browser.tabs.update(tab.id, { active: true });
        if (!active()) return;
        if (website.url !== tab.url) {
          invalidate(ERROR_MESSAGES.THE_TARGET_PAGE_HAS_CHANGED);
          return;
        }
        fields = await api.detectFields(tab);
      } finally {
        if (Number.isInteger(builder?.id)) {
          await browser.tabs.update(builder.id, { active: true }).catch(error => console.warn(error));
        }
      }
      if (!active()) return;
      const latest = await browser.tabs.get(tab.id);
      if (!active()) return;
      if (latest.url !== tab.url) {
        invalidate(ERROR_MESSAGES.THE_TARGET_PAGE_HAS_CHANGED);
        return;
      }
      status.textContent = fields.length
        ? BUILDER_MESSAGES.DETECTED(fields.length)
        : BUILDER_MESSAGES.NO_FIELDS;
      api.onDetected(tab, fields);
    } catch (error) {
      if (active()) status.textContent = error.message;
    } finally {
      busy = false;
      if (!destroyed) controls();
    }
  }


  // EVENTS
  /** Clears the selection when the target tab closes or navigates */
  function invalidate(message) {
    version++;
    select.value = "";
    status.textContent = message;
    controls();
  }


  /** Removes a closed website from the list */
  function removed(id) {
    if (getSelectedTab()?.id === id) invalidate(STATUS_MESSAGES.TARGET_TAB_CLOSED);
    const key = String(id);
    if (!tabs.delete(key)) return;
    for (const option of select.options) {
      if (option.value === key) {
        option.remove();
        break;
      }
    }
    controls();
  }


  /** Removes stale tab entries and cancels detection during a reload */
  function updated(id, change) {
    const tab = tabs.get(String(id));
    if (!tab) return;
    if (change.url && change.url !== tab.url) {
      const selected = getSelectedTab() === tab;
      if (selected) invalidate(ERROR_MESSAGES.THE_TARGET_PAGE_HAS_CHANGED);
      removed(id);
      if (selected) status.textContent += " " + BUILDER_MESSAGES.REFRESH;
    } else if (change.status === "loading" && busy && getSelectedTab() === tab) {
      invalidate(ERROR_MESSAGES.THE_TARGET_PAGE_HAS_CHANGED);
    }
  }


  // INITIALISE
  select.onchange = () => {
    version++;
    status.textContent = "";
    controls();
  };
  refresh.onclick = refreshTabs;
  detect.onclick = detectFields;
  browser.tabs.onRemoved.addListener(removed);
  browser.tabs.onUpdated.addListener(updated);
  refreshTabs();


  // CLEANUP
  /** Removes listeners and releases the tab list */
  function destroy() {
    destroyed = true;
    version++;
    browser.tabs.onRemoved.removeListener(removed);
    browser.tabs.onUpdated.removeListener(updated);
    select.onchange = null;
    refresh.onclick = null;
    detect.onclick = null;
    tabs.clear();
  }


  return { node: host, getSelectedTab, refreshTabs, destroy };
}