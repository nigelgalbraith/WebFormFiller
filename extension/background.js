// CONSTANTS

const EXTENSION = globalThis.browser || globalThis.chrome;
const APPLICATION_PATH = "index.html";
const CONTENT_SCRIPT_PATH = "extension/content.js";
const PAGE_LOAD_TIMEOUT = 30000;
const SESSION_KEY_PREFIX = "application_session_";
const CONTENT_ACTIONS = new Set([
  "populate",
  "click",
  "wait_for",
  "wait_until_gone",
  "select",
  "read"
]);


// STATE

const APPLICATION_SESSIONS = new Map();
let sessionInitialisation = null;


// VALIDATION

/** Checks whether the supplied URL is a supported website address */
function isSupportedUrl(url) {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}


/** Validates a supplied website configuration */
function validateWebsiteConfiguration(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("Invalid website configuration.");
  }
  if (!isSupportedUrl(config.url)) {
    throw new Error("The website configuration contains an invalid URL.");
  }
  if (!Array.isArray(config.forms) || config.forms.length === 0) {
    throw new Error("The website configuration contains no forms.");
  }
  return config;
}


/** Checks a tab against the configured origin and authorised page */
function matchesWebsite(tabUrl, configuredUrl, targetUrl = configuredUrl) {
  if (!isSupportedUrl(tabUrl) || !isSupportedUrl(configuredUrl) || !isSupportedUrl(targetUrl)) {
    return false;
  }
  const target = new URL(tabUrl);
  const configured = new URL(configuredUrl);
  const expected = new URL(targetUrl);
  const targetPath = target.pathname.replace(/\/+$/, "");
  const expectedPath = expected.pathname.replace(/\/+$/, "");
  return target.origin === configured.origin &&
    expected.origin === configured.origin &&
    targetPath === expectedPath &&
    (!expected.hash || target.hash === expected.hash);
}


/** Verifies that a message originates from the application page */
function validateSender(sender) {
  if (
    sender.id !== EXTENSION.runtime.id ||
    !sender.url ||
    !Number.isInteger(sender.tab?.id)
  ) {
    throw new Error("Invalid extension message source.");
  }
  const senderUrl = new URL(sender.url);
  const applicationUrl = new URL(
    EXTENSION.runtime.getURL(APPLICATION_PATH)
  );
  if (
    senderUrl.protocol !== applicationUrl.protocol ||
    senderUrl.host !== applicationUrl.host ||
    senderUrl.pathname !== applicationUrl.pathname
  ) {
    throw new Error("Unauthorised application page.");
  }
}


/** Checks whether website access has been granted */
async function hasWebsitePermission(url) {
  const origin = new URL(url).origin;
  return EXTENSION.permissions.contains({
    origins: [`${origin}/*`]
  });
}


// SESSION MANAGEMENT

/** Restores application sessions from browser session storage */
async function restoreApplicationSessions() {
  const storedSessions = await EXTENSION.storage.session.get(null);
  for (const [key, session] of Object.entries(storedSessions)) {
    if (!key.startsWith(SESSION_KEY_PREFIX)) continue;
    const applicationTabId = Number(
      key.slice(SESSION_KEY_PREFIX.length)
    );
    const targetUrl = session?.targetUrl ?? session?.websiteConfig?.url;
    if (
      !Number.isInteger(applicationTabId) ||
      !Number.isInteger(session?.targetTabId) ||
      !Number.isInteger(session?.connectionId) ||
      !isSupportedUrl(session?.websiteConfig?.url) ||
      !isSupportedUrl(targetUrl) ||
      new URL(targetUrl).origin !== new URL(session.websiteConfig.url).origin
    ) {
      await EXTENSION.storage.session.remove(key);
      continue;
    }
    APPLICATION_SESSIONS.set(applicationTabId, {
      targetTabId: session.targetTabId,
      websiteConfig: session.websiteConfig,
      targetUrl,
      connectionId: session.connectionId,
      navigation: null
    });
  }
}


/** Ensures stored sessions are restored before processing requests */
async function initialiseApplicationSessions() {
  if (!sessionInitialisation) {
    sessionInitialisation = restoreApplicationSessions()
      .catch((error) => {
        sessionInitialisation = null;
        throw error;
      });
  }
  await sessionInitialisation;
}


/** Saves an application connection to browser session storage */
async function saveApplicationSession(applicationTabId, session) {
  const key = `${SESSION_KEY_PREFIX}${applicationTabId}`;
  await EXTENSION.storage.session.set({
    [key]: {
      targetTabId: session.targetTabId,
      websiteConfig: session.websiteConfig,
      targetUrl: session.targetUrl,
      connectionId: session.connectionId
    }
  });
}


/** Removes an application connection from browser session storage */
async function removeApplicationSession(applicationTabId) {
  const key = `${SESSION_KEY_PREFIX}${applicationTabId}`;
  await EXTENSION.storage.session.remove(key);
}


/** Retrieves or creates the application session */
function getApplicationSession(sender) {
  validateSender(sender);
  const applicationTabId = sender.tab.id;
  if (!APPLICATION_SESSIONS.has(applicationTabId)) {
    APPLICATION_SESSIONS.set(applicationTabId, {
      targetTabId: null,
      websiteConfig: null,
      targetUrl: null,
      connectionId: 0,
      navigation: null
    });
  }
  return APPLICATION_SESSIONS.get(applicationTabId);
}


/** Clears the currently connected website */
async function clearConnection(applicationTabId, session) {
  session.targetTabId = null;
  session.websiteConfig = null;
  session.targetUrl = null;
  session.navigation = null;
  session.connectionId++;
  await removeApplicationSession(applicationTabId);
}


/** Retrieves the currently associated target tab ID */
function getTargetTabId(sender) {
  const session = getApplicationSession(sender);
  if (!Number.isInteger(session.targetTabId)) {
    throw new Error("No website is currently connected.");
  }
  return session.targetTabId;
}


/** Disconnects the currently associated website */
async function disconnectWebsite(sender) {
  const session = getApplicationSession(sender);
  await clearConnection(sender.tab.id, session);
  return {
    success: true,
    targetTab: null
  };
}


// APPLICATION

/** Opens the application independently of the current website */
async function openApplication(tab) {
  if (!Number.isInteger(tab.id)) return;
  await EXTENSION.tabs.create({
    url: EXTENSION.runtime.getURL(APPLICATION_PATH),
    active: true,
    windowId: tab.windowId,
    index: tab.index + 1
  });
}


// TAB MANAGEMENT

/** Retrieves the target browser tab and checks that it is accessible */
async function getTargetTab(tabId) {
  let tab;
  try {
    tab = await EXTENSION.tabs.get(tabId);
  } catch {
    throw new Error("The target browser tab is no longer available.");
  }
  if (!tab.url) {
    throw new Error("Website access unavailable.");
  }
  if (!isSupportedUrl(tab.url)) {
    throw new Error("This browser page cannot be used as a target website.");
  }
  return tab;
}


/** Waits for a browser tab to finish loading */
async function waitForTabLoad(tabId, timeout = PAGE_LOAD_TIMEOUT, url = null) {
  return new Promise((resolve, reject) => {
    let completed = false;
    let timer;
    function cleanup() {
      clearTimeout(timer);
      EXTENSION.tabs.onUpdated.removeListener(onUpdated);
      EXTENSION.tabs.onRemoved.removeListener(onRemoved);
    }
    function finish(error, tab) {
      if (completed) return;
      completed = true;
      cleanup();
      if (error) {
        reject(error);
      } else {
        resolve(tab);
      }
    }
    function onUpdated(updatedTabId, changeInfo, tab) {
      if (updatedTabId !== tabId) return;
      if (changeInfo.status === "complete") {
        finish(null, tab);
      }
    }
    function onRemoved(removedTabId) {
      if (removedTabId !== tabId) return;
      finish(new Error("The target website tab was closed."));
    }
    EXTENSION.tabs.onUpdated.addListener(onUpdated);
    EXTENSION.tabs.onRemoved.addListener(onRemoved);
    timer = setTimeout(() => {
      finish(new Error("The target website took too long to load."));
    }, timeout);
    const loading = url
      ? EXTENSION.tabs.update(tabId, { url })
        .then(() => EXTENSION.tabs.get(tabId))
      : EXTENSION.tabs.get(tabId);
    loading
      .then((tab) => {
        if (tab.status === "complete") {
          finish(null, tab);
        }
      })
      .catch((error) => {
        finish(error);
      });
  });
}


/** Returns the target tab information required by the application */
async function getTargetTabInfo(sender) {
  const session = getApplicationSession(sender);
  if (session.navigation) {
    try {
      await session.navigation;
    } catch {}
  }
  if (!Number.isInteger(session.targetTabId)) {
    return {
      success: true,
      targetTab: null
    };
  }
  const connectionId = session.connectionId;
  let tab;
  try {
    tab = await getTargetTab(session.targetTabId);
    if (!matchesWebsite(tab.url, session.websiteConfig?.url, session.targetUrl)) {
      throw new Error("The target tab no longer matches the configured website.");
    }
    if (!await hasWebsitePermission(tab.url)) {
      throw new Error("Website access permission is unavailable.");
    }
  } catch {
    if (session.connectionId === connectionId) {
      await clearConnection(sender.tab.id, session);
    }
    return {
      success: true,
      targetTab: null
    };
  }
  if (session.connectionId !== connectionId) {
    return {
      success: true,
      targetTab: null
    };
  }
  return {
    success: true,
    targetTab: {
      id: tab.id,
      url: tab.url,
      title: tab.title || ""
    }
  };
}


/** Opens a new website tab and establishes the connection */
async function connectWebsite(message, sender) {
  const session = getApplicationSession(sender);
  const applicationTabId = sender.tab.id;
  const clearing = clearConnection(applicationTabId, session);
  const connectionId = session.connectionId;
  await clearing;
  const websiteConfig = validateWebsiteConfiguration(
    message.websiteConfig
  );
  if (!await hasWebsitePermission(websiteConfig.url)) {
    throw new Error("Website access permission has not been granted.");
  }
  let tab = await EXTENSION.tabs.create({
    url: websiteConfig.url,
    active: false,
    windowId: sender.tab.windowId,
    index: sender.tab.index + 1,
    openerTabId: applicationTabId
  });
  tab = await waitForTabLoad(tab.id);
  if (!matchesWebsite(tab.url, websiteConfig.url)) {
    throw new Error("The website redirected away from the configured page.");
  }
  if (
    session.connectionId !== connectionId ||
    APPLICATION_SESSIONS.get(applicationTabId) !== session
  ) {
    throw new Error("Website connection was cancelled.");
  }
  await injectContentScript(tab.id);
  tab = await getTargetTab(tab.id);
  if (!matchesWebsite(tab.url, websiteConfig.url)) {
    throw new Error("The target tab no longer matches the configured website.");
  }
  if (
    session.connectionId !== connectionId ||
    APPLICATION_SESSIONS.get(applicationTabId) !== session
  ) {
    throw new Error("Website connection was cancelled.");
  }
  session.targetTabId = tab.id;
  session.websiteConfig = websiteConfig;
  session.targetUrl = tab.url;
  try {
    await saveApplicationSession(applicationTabId, session);
  } catch (error) {
    if (session.connectionId === connectionId) {
      await clearConnection(applicationTabId, session);
    }
    throw error;
  }
  if (
    session.connectionId !== connectionId ||
    APPLICATION_SESSIONS.get(applicationTabId) !== session
  ) {
    throw new Error("Website connection was cancelled.");
  }
  return getTargetTabInfo(sender);
}


/** Activates the target tab and brings its browser window into focus */
async function focusTargetTab(tab) {
  await EXTENSION.tabs.update(tab.id, {
    active: true
  });
  await EXTENSION.windows.update(tab.windowId, {
    focused: true
  });
  return {
    success: true
  };
}


/** Navigates to and authorises a configured workflow destination */
async function navigateTargetTab(tab, step, session, sender) {
  if (typeof step?.url !== "string" || !step.url.trim()) {
    throw new Error("Navigation URL is missing.");
  }
  const destination = new URL(step.url, tab.url);
  const websiteConfig = session.websiteConfig;
  const configured = new URL(websiteConfig.url);
  if (!isSupportedUrl(destination.href)) {
    throw new Error("Unsupported navigation URL.");
  }
  if (destination.origin !== configured.origin) {
    throw new Error("Navigation outside the configured website is not permitted.");
  }
  const applicationTabId = sender.tab.id;
  const connectionId = ++session.connectionId;
  try {
    await waitForTabLoad(tab.id, PAGE_LOAD_TIMEOUT, destination.href);
    tab = await getTargetTab(tab.id);
    if (!matchesWebsite(tab.url, websiteConfig.url, destination.href)) {
      throw new Error("The website redirected away from the workflow destination.");
    }
    if (!await hasWebsitePermission(tab.url)) {
      throw new Error("Website access permission is unavailable.");
    }
    if (
      session.connectionId !== connectionId ||
      session.targetTabId !== tab.id ||
      APPLICATION_SESSIONS.get(applicationTabId) !== session
    ) {
      throw new Error("The website connection has changed.");
    }
    session.targetUrl = tab.url;
    await saveApplicationSession(applicationTabId, session);
    if (
      session.connectionId !== connectionId ||
      APPLICATION_SESSIONS.get(applicationTabId) !== session
    ) {
      throw new Error("The website connection has changed.");
    }
    return {
      success: true,
      url: tab.url,
      targetTab: {
        id: tab.id,
        url: tab.url,
        title: tab.title || ""
      }
    };
  } catch (error) {
    if (
      session.connectionId === connectionId &&
      APPLICATION_SESSIONS.get(applicationTabId) === session
    ) {
      await clearConnection(applicationTabId, session);
    }
    throw error;
  }
}


/** Removes closed application sessions and disconnected target tabs */
async function onTabRemoved(tabId) {
  await initialiseApplicationSessions();
  const applicationSession = APPLICATION_SESSIONS.get(tabId);
  if (applicationSession) {
    const clearing = clearConnection(tabId, applicationSession);
    APPLICATION_SESSIONS.delete(tabId);
    await clearing;
  }
  for (const [applicationTabId, session] of APPLICATION_SESSIONS) {
    if (session.targetTabId === tabId) {
      await clearConnection(applicationTabId, session);
    }
  }
}


// CONTENT SCRIPT

/** Injects the content script into the target website */
async function injectContentScript(tabId) {
  await EXTENSION.scripting.executeScript({
    target: {
      tabId,
      allFrames: false
    },
    files: [CONTENT_SCRIPT_PATH]
  });
}


/** Sends an action to the content script running in the target tab */
async function sendContentAction(tab, message, websiteConfig) {
  if (!Number.isInteger(message.timeout) || message.timeout <= 0) {
    throw new Error("Invalid workflow timeout.");
  }
  await injectContentScript(tab.id);
  const response = await EXTENSION.tabs.sendMessage(
    tab.id,
    {
      type: "content:execute",
      action: message.action,
      instructions: message.instructions || [],
      step: message.step || {},
      expectedUrl: tab.url,
      configuredUrl: websiteConfig.url,
      timeout: message.timeout
    },
    { frameId: 0 }
  );
  if (!response) {
    throw new Error("No response received from the target website.");
  }
  return response;
}


// WORKFLOW

/** Validates and routes a workflow action to the appropriate handler */
async function executeWorkflowAction(message, sender) {
  const session = getApplicationSession(sender);
  if (session.navigation) {
    await session.navigation;
  }
  const tabId = getTargetTabId(sender);
  const connectionId = session.connectionId;
  if (message.tabId !== tabId) {
    throw new Error("Workflow target does not match the connected browser tab.");
  }
  if (!session.websiteConfig) {
    throw new Error("No website configuration has been loaded.");
  }
  const websiteConfig = session.websiteConfig;
  let tab;
  try {
    tab = await getTargetTab(tabId);
    if (!matchesWebsite(tab.url, websiteConfig.url, session.targetUrl)) {
      throw new Error("The target tab no longer matches the configured website.");
    }
    if (!await hasWebsitePermission(tab.url)) {
      throw new Error("Website access permission is unavailable.");
    }
  } catch (error) {
    if (
      session.connectionId === connectionId &&
      APPLICATION_SESSIONS.get(sender.tab.id) === session
    ) {
      await clearConnection(sender.tab.id, session);
    }
    throw error;
  }
  if (
    session.connectionId !== connectionId ||
    APPLICATION_SESSIONS.get(sender.tab.id) !== session
  ) {
    throw new Error("The website connection has changed.");
  }
  switch (message.action) {
    case "focus_tab":
      return focusTargetTab(tab);
    case "navigate": {
      const navigation = navigateTargetTab(tab, message.step, session, sender);
      session.navigation = navigation;
      try {
        return await navigation;
      } finally {
        if (session.navigation === navigation) session.navigation = null;
      }
    }
    default:
      if (!CONTENT_ACTIONS.has(message.action)) {
        throw new Error(`Unsupported browser action: ${message.action}`);
      }
      return sendContentAction(tab, message, websiteConfig);
  }
}


// MESSAGES

/** Routes incoming application messages */
async function handleMessage(message, sender) {
  validateSender(sender);
  await initialiseApplicationSessions();
  switch (message.type) {
    case "target:get":
      return getTargetTabInfo(sender);
    case "target:connect":
      return connectWebsite(message, sender);
    case "target:disconnect":
      return disconnectWebsite(sender);
    case "workflow:execute":
      return executeWorkflowAction(message, sender);
    default:
      throw new Error(`Unsupported message type: ${message.type}`);
  }
}


/** Handles asynchronous messages from the application page */
function onMessage(message, sender, sendResponse) {
  if (!message || typeof message !== "object") return false;
  if (![
    "target:get",
    "target:connect",
    "target:disconnect",
    "workflow:execute"
  ].includes(message.type)) {
    return false;
  }
  handleMessage(message, sender)
    .then(function (response) {
      sendResponse(response);
    })
    .catch(function (error) {
      sendResponse({
        success: false,
        error: error.message
      });
    });
  return true;
}


// INITIALISE

/** Registers the extension toolbar button and message listeners */
EXTENSION.action.onClicked.addListener(openApplication);
EXTENSION.runtime.onMessage.addListener(onMessage);
EXTENSION.tabs.onRemoved.addListener((tabId) => {
  onTabRemoved(tabId).catch((error) => {
    console.error("Application session cleanup failed:", error);
  });
});