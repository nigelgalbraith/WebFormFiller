// CONSTANTS
const {
  BROWSER_MESSAGES,
  BROWSER_MESSAGE_SETTINGS,
  BROWSER_SETTINGS,
  ERROR_MESSAGES,
  PARSING,
  STATUS_MESSAGES,
  STORAGE,
  TIMEOUTS,
  WORKFLOWS,
  WORKFLOW_ACTIONS
} = globalThis.WebFormFillerConstants;

// STATE
const EXTENSION = globalThis.browser || globalThis.chrome;
const {
  tabs,
  runtime,
  storage,
  permissions,
  scripting,
  windows,
  alarms
} = EXTENSION;
const APP = new URL(runtime.getURL(BROWSER_SETTINGS.APPLICATION_PAGE));
const pending = new Map();


// AUTOMATIC LOCKING
let storageModule;
let alarmQueue = Promise.resolve();


/** Loads the storage module from the extension's own package */
function getStorageManager() {
  if (!storageModule) {
    storageModule = import(runtime.getURL("js/core/storageManager.js")).catch(error => {
      storageModule = null;
      throw error;
    });
  }
  return storageModule;
}


/** Rechecks expiry under the shared storage lock before scheduling */
async function syncAutoLock(manager) {
  const name = manager.AUTO_LOCK.ALARM;
  const deadline = await manager.getAutoLockDeadline();
  if (deadline === null) {
    await alarms.clear(name);
    return;
  }
  const current = await alarms.get(name);
  if (current?.scheduledTime === deadline) return;
  await alarms.create(name, {
    when: deadline
  });
}


/** Serialises alarm updates and retries a failed check after one minute */
function updateAutoLock(shouldUpdate = () => true) {
  alarmQueue = alarmQueue.then(async () => {
    const manager = await getStorageManager();
    if (!shouldUpdate(manager.AUTO_LOCK)) return;
    try {
      await syncAutoLock(manager);
    } catch (error) {
      console.error("Automatic locking check failed", error);
      await alarms.create(manager.AUTO_LOCK.ALARM, {
        delayInMinutes: 1
      });
    }
  }).catch(error => {
    console.error("Automatic locking unavailable", error);
  });
  return alarmQueue;
}


/** Ignores changes unrelated to the encryption key or timeout */
function onLockStorageChanged(changes, area) {
  if (area !== "local" && area !== "session") return;
  const changed = key => changes[key]?.oldValue !== changes[key]?.newValue;
  return updateAutoLock(settings => area === "session"
    ? changed(STORAGE.SESSION_KEY) || changed(settings.ACTIVITY)
    : changed(settings.PREFERENCE));
}


/** Rechecks the latest activity when the automatic lock alarm fires */
function onLockAlarm(alarm) {
  return updateAutoLock(settings => alarm.name === settings.ALARM);
}


// VALIDATION
/** Returns the origin of a supported website */
function websiteOrigin(url) {
  try {
    const parsed = new URL(url);
    return BROWSER_SETTINGS.SUPPORTED_WEBSITE_PROTOCOLS.includes(parsed.protocol)
      ? parsed.origin
      : null;
  } catch {
    return null;
  }
}


/** Checks a tab against the configured origin and authorised page */
function matchesWebsite(url, configured, expected = configured) {
  const site = websiteOrigin(configured);
  if (
    !site ||
    websiteOrigin(url) !== site ||
    websiteOrigin(expected) !== site
  ) {
    return false;
  }
  const actual = new URL(url);
  const page = new URL(expected);
  return actual.pathname.replace(PARSING.TRAILING_SLASH, "") ===
    page.pathname.replace(PARSING.TRAILING_SLASH, "") &&
    actual.search === page.search &&
    actual.hash === page.hash;
}


/** Verifies that a message originates from the application page */
function validateSender(sender) {
  const url = new URL(sender.url);
  if (
    sender.id !== runtime.id ||
    !Number.isInteger(sender.tab?.id) ||
    url.protocol !== APP.protocol ||
    url.host !== APP.host ||
    url.pathname !== APP.pathname
  ) {
    throw new Error(ERROR_MESSAGES.UNAUTHORISED_APPLICATION_PAGE);
  }
}


/** Checks whether website access has been granted */
async function checkPermission(url) {
  const site = websiteOrigin(url);
  if (
    !site ||
    !await permissions.contains({
      origins: [site + BROWSER_SETTINGS.HOST_PERMISSION_SUFFIX]
    })
  ) {
    throw new Error(ERROR_MESSAGES.WEBSITE_ACCESS_PERMISSION_HAS_NOT_BEEN_GRANTED);
  }
}


// APPLICATION
/** Generates the source website session key */
function sourceKey(id) {
  return STORAGE.SOURCE_SESSION_KEY_PREFIX + id;
}


/** Generates the connected website session key */
function targetKey(id) {
  return STORAGE.TARGET_SESSION_KEY_PREFIX + id;
}


/** Retrieves a stored browser session */
async function readSession(key) {
  return (await storage.session.get(key))[key];
}


/** Opens the application and remembers the originating website */
async function openApplication(tab) {
  if (!Number.isInteger(tab.id)) return;
  const app = await tabs.create({
    url: BROWSER_SETTINGS.BLANK_PAGE_URL,
    active: true,
    windowId: tab.windowId,
    index: tab.index + 1
  });
  try {
    const site = websiteOrigin(tab.url);
    if (site) {
      await storage.session.set({
        [sourceKey(app.id)]: {
          id: tab.id,
          site
        }
      });
    }
    await tabs.update(app.id, {
      url: APP.href
    });
  } catch (error) {
    await storage.session.remove(sourceKey(app.id));
    throw error;
  }
}


/** Retrieves and verifies the originating website tab */
async function getSource(id) {
  const source = await readSession(sourceKey(id));
  if (!source) return null;
  const tab = await tabs.get(source.id).catch(() => null);
  if (tab && websiteOrigin(tab.url) === source.site) {
    return tab;
  }
  await storage.session.remove(sourceKey(id));
  return null;
}


/** Returns the browser tab details required by the application */
function describe(tab) {
  return tab
    ? {
        id: tab.id,
        url: tab.url,
        title: tab.title || ""
      }
    : null;
}


/** Creates a standard website connection response */
function result(tab) {
  return {
    success: true,
    targetTab: describe(tab)
  };
}


// TAB MANAGEMENT
/** Waits for a browser tab to finish loading */
function waitForTabLoad(id, url = null) {
  return new Promise((resolve, reject) => {
    function finish(error, tab) {
      clearTimeout(timer);
      tabs.onUpdated.removeListener(updated);
      tabs.onRemoved.removeListener(removed);
      if (error) reject(error);
      else resolve(tab);
    }
    function updated(tabId, change, tab) {
      if (tabId === id && change.status === "complete") {
        finish(null, tab);
      }
    }
    function removed(tabId) {
      if (tabId === id) {
        finish(new Error(ERROR_MESSAGES.WEBSITE_TAB_WAS_CLOSED));
      }
    }
    const timer = setTimeout(() => {
      finish(new Error(ERROR_MESSAGES.WEBSITE_TOOK_TOO_LONG_TO_LOAD));
    }, TIMEOUTS.PAGE_LOAD);
    tabs.onUpdated.addListener(updated);
    tabs.onRemoved.addListener(removed);
    const loading = url
      ? tabs.update(id, { url }).then(() => tabs.get(id))
      : tabs.get(id);
    loading.then(tab => {
      if (tab.status === "complete") {
        finish(null, tab);
      }
    }).catch(error => finish(error));
  });
}


/** Checks that the website tab is still authorised */
async function checkTab(id, configured, expected = configured) {
  const tab = await tabs.get(id);
  if (!matchesWebsite(tab.url, configured, expected)) {
    throw new Error(ERROR_MESSAGES.THE_TAB_NO_LONGER_MATCHES_THE_AUTHORISED_PAGE);
  }
  await checkPermission(tab.url);
  return tab;
}


/** Injects the content script into the target website */
async function inject(id) {
  await scripting.executeScript({
    target: {
      tabId: id,
      allFrames: false
    },
    files: BROWSER_SETTINGS.CONTENT_SCRIPT_FILES
  });
}


/** Disconnects the currently associated website */
async function disconnect(id) {
  await storage.session.remove(targetKey(id));
  return result(null);
}


/** Remembers the connection without storing the complete configuration */
async function rememberTarget(id, tab, configured) {
  await storage.session.set({
    [targetKey(id)]: {
      tabId: tab.id,
      configured,
      expected: tab.url
    }
  });
}


/** Connects to an existing website or manually opens a new website */
async function connectWebsite(message, app) {
  const config = message.websiteConfig;
  if (
    !websiteOrigin(config?.url) ||
    !Array.isArray(config.forms) ||
    !config.forms.length
  ) {
    throw new Error(ERROR_MESSAGES.INVALID_CONFIG);
  }
  await disconnect(app.id);
  await checkPermission(config.url);
  let tab = message.forceNewTab === true
    ? null
    : await getSource(app.id);
  if (!matchesWebsite(tab?.url, config.url)) {
    if (message.automatic === true) {
      return result(null);
    }
    tab = await tabs.create({
      url: config.url,
      active: false,
      windowId: app.windowId,
      index: app.index + 1,
      openerTabId: app.id
    });
  }
  await waitForTabLoad(tab.id);
  await checkTab(tab.id, config.url);
  await inject(tab.id);
  tab = await checkTab(tab.id, config.url);
  await rememberTarget(app.id, tab, config.url);
  return result(tab);
}


// WORKFLOW
/** Validates and executes an authorised workflow action */
async function execute(message, app, target, tab) {
  if (message.tabId !== tab.id) {
    throw new Error(ERROR_MESSAGES.WORKFLOW_TARGET_MISMATCH);
  }
  if (message.action === WORKFLOW_ACTIONS.FOCUS_TAB) {
    await tabs.update(tab.id, {
      active: true
    });
    await windows.update(tab.windowId, {
      focused: true
    });
    return {
      success: true
    };
  }
  if (message.action === WORKFLOW_ACTIONS.NAVIGATE) {
    const path = message.step?.url;
    if (typeof path !== "string" || !path.trim()) {
      throw new Error(ERROR_MESSAGES.MISSING_NAVIGATION_URL);
    }
    const url = new URL(path, tab.url).href;
    if (websiteOrigin(url) !== websiteOrigin(target.configured)) {
      throw new Error(ERROR_MESSAGES.NAVIGATION_OUTSIDE_THE_CONFIGURED_WEBSITE_IS_NOT_PERMITTED);
    }
    await disconnect(app.id);
    await waitForTabLoad(tab.id, url);
    tab = await checkTab(tab.id, target.configured, url);
    await rememberTarget(app.id, tab, target.configured);
    return {
      ...result(tab),
      url: tab.url
    };
  }
  if (!WORKFLOWS.CONTENT_ACTIONS.includes(message.action)) {
    throw new Error(ERROR_MESSAGES.UNSUPPORTED_BROWSER_ACTION);
  }
  if (!Number.isInteger(message.timeout) || message.timeout <= 0) {
    throw new Error(ERROR_MESSAGES.INVALID_WORKFLOW_TIMEOUT);
  }
  await inject(tab.id);
  tab = await checkTab(
    tab.id,
    target.configured,
    target.expected
  );
  const response = await tabs.sendMessage(
    tab.id,
    {
      type: BROWSER_MESSAGES.CONTENT_EXECUTE,
      action: message.action,
      instructions: message.instructions || [],
      step: message.step || {},
      expectedUrl: tab.url,
      configuredUrl: target.configured,
      timeout: message.timeout
    },
    {
      frameId: 0
    }
  );
  if (!response) {
    throw new Error(ERROR_MESSAGES.NO_RESPONSE_RECEIVED_FROM_THE_TARGET_WEBSITE);
  }
  return response;
}


// MESSAGES
/** Routes incoming application messages */
async function handleMessage(message, app) {
  switch (message.type) {
    case BROWSER_MESSAGES.SOURCE_GET:
      return {
        success: true,
        sourceTab: describe(await getSource(app.id))
      };
    case BROWSER_MESSAGES.TARGET_CONNECT:
      return connectWebsite(message, app);
    case BROWSER_MESSAGES.TARGET_DISCONNECT:
      return disconnect(app.id);
  }
  const target = await readSession(targetKey(app.id));
  let tab;
  try {
    if (!target) {
      throw new Error(ERROR_MESSAGES.NO_WEBSITE_IS_CURRENTLY_CONNECTED);
    }
    tab = await checkTab(
      target.tabId,
      target.configured,
      target.expected
    );
  } catch (error) {
    await disconnect(app.id);
    if (message.type === BROWSER_MESSAGES.TARGET_GET) {
      return result(null);
    }
    throw error;
  }
  if (message.type === BROWSER_MESSAGES.TARGET_GET) {
    return result(tab);
  }
  return execute(message, app, target, tab);
}


/** Processes operations for each application tab in order */
function queue(id, action) {
  const previous = pending.get(id) || Promise.resolve();
  const task = previous.catch(() => {}).then(action);
  pending.set(id, task);
  return task.finally(() => {
    if (pending.get(id) === task) {
      pending.delete(id);
    }
  });
}


/** Handles asynchronous messages from the application page */
function onMessage(message, sender, respond) {
  if (!BROWSER_MESSAGE_SETTINGS.APPLICATION_TYPES.includes(message?.type)) {
    return false;
  }
  try {
    validateSender(sender);
  } catch (error) {
    respond({
      success: false,
      error: error.message
    });
    return false;
  }
  queue(sender.tab.id, () => handleMessage(message, sender.tab))
    .then(respond, error => respond({
      success: false,
      error: error.message
    }));
  return true;
}


// INITIALISE
/** Registers the extension toolbar button and message listeners */
EXTENSION.action.onClicked.addListener(openApplication);
runtime.onMessage.addListener(onMessage);


// TAB CLEANUP
/** Removes stored website connections when an application tab closes */
tabs.onRemoved.addListener(id => {
  queue(id, () => storage.session.remove([
    sourceKey(id),
    targetKey(id)
  ])).catch(error => {
    console.error(STATUS_MESSAGES.SESSION_CLEANUP_ERROR, error);
  });
});


// AUTOMATIC LOCKING EVENTS
/** Monitors session changes and restores the current automatic lock alarm */
storage.onChanged.addListener(onLockStorageChanged);
alarms.onAlarm.addListener(onLockAlarm);
updateAutoLock();