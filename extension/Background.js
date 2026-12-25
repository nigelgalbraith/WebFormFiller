// STATE
const EXTENSION = globalThis.browser || globalThis.chrome;
const APPLICATION_PATH = "index.html";
const APPLICATION_CONFIG_PATH = "config/ApplicationConfig.json";
const CONTENT_SCRIPT_PATH = "extension/Content.js";
const DEFAULT_TIMEOUT = 10000;

const CONTENT_ACTIONS = new Set([
  "populate",
  "click",
  "wait_for",
  "wait_until_gone",
  "select",
  "read"
]);

// CONFIGURATION
/** Loads a JSON configuration file from the extension directory */
async function loadConfigurationFile(path) {
  const url = EXTENSION.runtime.getURL(path);
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to load configuration: ${path}`);
  }
  return response.json();
}


/** Retrieves an enabled website configuration */
async function getWebsiteConfiguration(websiteId) {
  const config = await loadConfigurationFile(APPLICATION_CONFIG_PATH);
  const website = config.websites.find((item) => {
    return item.id === websiteId && item.enabled === true;
  });
  if (!website) {
    throw new Error(`Website configuration unavailable: ${websiteId}`);
  }
  return loadConfigurationFile(website.config);
}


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
  if (sender.id !== EXTENSION.runtime.id || !sender.url || !sender.tab) {
    throw new Error("Invalid extension message source.");
  }
  const senderUrl = new URL(sender.url);
  const applicationUrl = new URL(EXTENSION.runtime.getURL(APPLICATION_PATH));
  if (
    senderUrl.protocol !== applicationUrl.protocol ||
    senderUrl.host !== applicationUrl.host ||
    senderUrl.pathname !== applicationUrl.pathname
  ) {
    throw new Error("Unauthorised application page.");
  }
  return senderUrl;
}


/** Retrieves the original target tab ID from the application URL */
function getTargetTabId(sender) {
  const senderUrl = validateSender(sender);
  const value = senderUrl.searchParams.get("tabId");
  if (!value || !/^\d+$/.test(value)) {
    throw new Error("Target browser tab is missing.");
  }
  const tabId = Number(value);
  if (!Number.isSafeInteger(tabId) || tabId < 0) {
    throw new Error("Invalid target browser tab.");
  }
  if (
    Number.isInteger(sender.tab.openerTabId) &&
    sender.tab.openerTabId !== tabId
  ) {
    throw new Error("Target tab does not match the original website.");
  }
  return tabId;
}


// APPLICATION
/** Opens the application in a new tab beside the selected website */
async function openApplication(tab) {
  if (!Number.isInteger(tab.id)) return;
  const url = new URL(EXTENSION.runtime.getURL(APPLICATION_PATH));
  url.searchParams.set("tabId", String(tab.id));
  await EXTENSION.tabs.create({
    url: url.href,
    active: true,
    windowId: tab.windowId,
    index: tab.index + 1,
    openerTabId: tab.id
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
    throw new Error("Website access unavailable. Reopen the extension from the target tab.");
  }
  if (!isSupportedUrl(tab.url)) {
    throw new Error("This browser page cannot be used as a target website.");
  }
  return tab;
}


/** Returns the target tab information required by the application */
async function getTargetTabInfo(sender) {
  const tabId = getTargetTabId(sender);
  const tab = await getTargetTab(tabId);
  return {
    success: true,
    targetTab: {
      id: tab.id,
      url: tab.url,
      title: tab.title || ""
    }
  };
}


/** Activates the target tab and brings its browser window into focus */
async function focusTargetTab(tab) {
  await EXTENSION.tabs.update(tab.id, { active: true });
  await EXTENSION.windows.update(tab.windowId, { focused: true });
  return { success: true };
}


/** Navigates within the configured website */
async function navigateTargetTab(tab, step, websiteConfig) {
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
  const tabId = getTargetTabId(sender);
  if (message.tabId !== tabId) {
    throw new Error("Workflow target does not match the original browser tab.");
  }
  const websiteConfig = await getWebsiteConfiguration(message.websiteId);
  const tab = await getTargetTab(tabId);
  if (!matchesWebsite(tab.url, websiteConfig.url)) {
    throw new Error("The target tab no longer matches the configured website.");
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
    case "workflow:execute":
      return executeWorkflowAction(message, sender);
    default:
      throw new Error(`Unsupported message type: ${message.type}`);
  }
}


/** Handles asynchronous messages from the application page */
function onMessage(message, sender, sendResponse) {
  if (!message || typeof message !== "object") return false;
  if (!["target:get", "workflow:execute"].includes(message.type)) {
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
/** Registers the extension toolbar button and message listener */
EXTENSION.action.onClicked.addListener(openApplication);
EXTENSION.runtime.onMessage.addListener(onMessage);