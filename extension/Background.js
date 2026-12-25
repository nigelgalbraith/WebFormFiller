// CONSTANTS
const EXTENSION = globalThis.browser || globalThis.chrome;
const APPLICATION_PATH = "index.html";
const CONTENT_SCRIPT_PATH = "extension/Content.js";
const DEFAULT_TIMEOUT = 10000;
const PAGE_LOAD_TIMEOUT = 30000;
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


/** Checks whether a browser tab matches the configured website */
function matchesWebsite(tabUrl, configuredUrl) {
  if (!isSupportedUrl(tabUrl) || !isSupportedUrl(configuredUrl)) {
    return false;
  }
  const target = new URL(tabUrl);
  const configured = new URL(configuredUrl);
  const targetPath = target.pathname.replace(/\/+$/, "");
  const configuredPath = configured.pathname.replace(/\/+$/, "");
  return target.origin === configured.origin &&
    targetPath === configuredPath &&
    (!configured.hash || target.hash === configured.hash);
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
/** Retrieves or creates the application session */
function getApplicationSession(sender) {
  validateSender(sender);
  const applicationTabId = sender.tab.id;
  if (!APPLICATION_SESSIONS.has(applicationTabId)) {
    APPLICATION_SESSIONS.set(applicationTabId, {
      targetTabId: null,
      websiteConfig: null,
      connectionId: 0
    });
  }
  return APPLICATION_SESSIONS.get(applicationTabId);
}


/** Clears the currently connected website */
function clearConnection(session) {
  session.targetTabId = null;
  session.websiteConfig = null;
  session.connectionId++;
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
function disconnectWebsite(sender) {
  const session = getApplicationSession(sender);
  clearConnection(session);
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


/** Finds an existing browser tab matching the configured website */
async function findWebsiteTab(websiteConfig, sender) {
  const tabs = await EXTENSION.tabs.query({
    windowId: sender.tab.windowId
  });
  return tabs.find((tab) => {
    return tab.id !== sender.tab.id &&
      matchesWebsite(tab.url, websiteConfig.url);
  }) || null;
}


/** Waits for a browser tab to finish loading */
async function waitForTabLoad(tabId, timeout = PAGE_LOAD_TIMEOUT) {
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
    EXTENSION.tabs.get(tabId)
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
    if (!matchesWebsite(tab.url, session.websiteConfig?.url)) {
      throw new Error("The target tab no longer matches the configured website.");
    }
    if (!await hasWebsitePermission(tab.url)) {
      throw new Error("Website access permission is unavailable.");
    }
  } catch {
    if (session.connectionId === connectionId) {
      clearConnection(session);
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


/** Opens or connects to the website defined in the configuration */
async function connectWebsite(message, sender) {
  const session = getApplicationSession(sender);
  clearConnection(session);
  const connectionId = session.connectionId;
  const websiteConfig = validateWebsiteConfiguration(
    message.websiteConfig
  );
  if (!await hasWebsitePermission(websiteConfig.url)) {
    throw new Error("Website access permission has not been granted.");
  }
  let tab = await findWebsiteTab(websiteConfig, sender);
  if (!tab) {
    tab = await EXTENSION.tabs.create({
      url: websiteConfig.url,
      active: false,
      windowId: sender.tab.windowId,
      index: sender.tab.index + 1,
      openerTabId: sender.tab.id
    });
  }
  tab = await waitForTabLoad(tab.id);
  if (!matchesWebsite(tab.url, websiteConfig.url)) {
    throw new Error("The website redirected away from the configured page.");
  }
  if (
    session.connectionId !== connectionId ||
    APPLICATION_SESSIONS.get(sender.tab.id) !== session
  ) {
    throw new Error("Website connection was cancelled.");
  }
  await injectContentScript(tab.id);
  if (
    session.connectionId !== connectionId ||
    APPLICATION_SESSIONS.get(sender.tab.id) !== session
  ) {
    throw new Error("Website connection was cancelled.");
  }
  session.targetTabId = tab.id;
  session.websiteConfig = websiteConfig;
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


/** Navigates within the configured website */
async function navigateTargetTab(tab, step, websiteConfig) {
  if (typeof step?.url !== "string" || !step.url.trim()) {
    throw new Error("Navigation URL is missing.");
  }
  const destination = new URL(step.url, tab.url);
  const configured = new URL(websiteConfig.url);
  if (!isSupportedUrl(destination.href)) {
    throw new Error("Unsupported navigation URL.");
  }
  if (destination.origin !== configured.origin) {
    throw new Error("Navigation outside the configured website is not permitted.");
  }
  await EXTENSION.tabs.update(tab.id, {
    url: destination.href
  });
  return {
    success: true,
    url: destination.href
  };
}


/** Removes closed application sessions and disconnected target tabs */
function onTabRemoved(tabId) {
  const applicationSession = APPLICATION_SESSIONS.get(tabId);
  if (applicationSession) {
    clearConnection(applicationSession);
    APPLICATION_SESSIONS.delete(tabId);
  }
  for (const session of APPLICATION_SESSIONS.values()) {
    if (session.targetTabId === tabId) {
      clearConnection(session);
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
  await injectContentScript(tab.id);
  const timeout = Number.isInteger(message.timeout) && message.timeout > 0
    ? message.timeout
    : DEFAULT_TIMEOUT;
  const response = await EXTENSION.tabs.sendMessage(
    tab.id,
    {
      type: "content:execute",
      action: message.action,
      instructions: message.instructions || [],
      step: message.step || {},
      expectedUrl: tab.url,
      configuredUrl: websiteConfig.url,
      timeout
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
  const tabId = getTargetTabId(sender);
  const connectionId = session.connectionId;
  if (message.tabId !== tabId) {
    throw new Error("Workflow target does not match the connected browser tab.");
  }
  if (!session.websiteConfig) {
    throw new Error("No website configuration has been loaded.");
  }
  const websiteConfig = session.websiteConfig;
  const tab = await getTargetTab(tabId);
  if (!matchesWebsite(tab.url, websiteConfig.url)) {
    throw new Error("The target tab no longer matches the configured website.");
  }
  if (!await hasWebsitePermission(tab.url)) {
    throw new Error("Website access permission is unavailable.");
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
    case "navigate":
      return navigateTargetTab(tab, message.step, websiteConfig);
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
EXTENSION.tabs.onRemoved.addListener(onTabRemoved);