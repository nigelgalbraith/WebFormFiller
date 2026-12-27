// CONSTANTS
const EXTENSION = globalThis.browser || globalThis.chrome;
const { tabs, runtime, storage, permissions, scripting, windows } = EXTENSION;
const APP = new URL(runtime.getURL("index.html"));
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
const pending = new Map();


// VALIDATION
/** Returns the origin of a supported website */
function websiteOrigin(url) {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol)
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
  return actual.pathname.replace(/\/+$/, "") ===
    page.pathname.replace(/\/+$/, "") &&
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
    throw new Error("Unauthorised application page.");
  }
}


/** Checks whether website access has been granted */
async function checkPermission(url) {
  const site = websiteOrigin(url);
  if (
    !site ||
    !await permissions.contains({
      origins: [site + "/*"]
    })
  ) {
    throw new Error("Website access permission has not been granted.");
  }
}


// APPLICATION
/** Generates the source website session key */
function sourceKey(id) {
  return "webform_source_" + id;
}


/** Generates the connected website session key */
function targetKey(id) {
  return "application_session_" + id;
}


/** Retrieves a stored browser session */
async function readSession(key) {
  return (await storage.session.get(key))[key];
}


/** Opens the application and remembers the originating website */
async function openApplication(tab) {
  if (!Number.isInteger(tab.id)) return;
  const app = await tabs.create({
    url: "about:blank",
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
        finish(new Error("Website tab was closed."));
      }
    }
    const timer = setTimeout(() => {
      finish(new Error("Website took too long to load."));
    }, PAGE_LOAD_TIMEOUT);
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
    throw new Error("The tab no longer matches the authorised page.");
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
    files: ["extension/content.js"]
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
    throw new Error("Invalid website configuration.");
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
    throw new Error("Workflow target mismatch.");
  }
  if (message.action === "focus_tab") {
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
  if (message.action === "navigate") {
    const path = message.step?.url;
    if (typeof path !== "string" || !path.trim()) {
      throw new Error("Missing navigation URL.");
    }
    const url = new URL(path, tab.url).href;
    if (websiteOrigin(url) !== websiteOrigin(target.configured)) {
      throw new Error("Navigation outside the configured website is not permitted.");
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
  if (!CONTENT_ACTIONS.has(message.action)) {
    throw new Error("Unsupported browser action.");
  }
  if (!Number.isInteger(message.timeout) || message.timeout <= 0) {
    throw new Error("Invalid workflow timeout.");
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
      type: "content:execute",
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
    throw new Error("No response received from the target website.");
  }
  return response;
}


// MESSAGES
/** Routes incoming application messages */
async function handleMessage(message, app) {
  switch (message.type) {
    case "source:get":
      return {
        success: true,
        sourceTab: describe(await getSource(app.id))
      };
    case "target:connect":
      return connectWebsite(message, app);
    case "target:disconnect":
      return disconnect(app.id);
  }
  const target = await readSession(targetKey(app.id));
  let tab;
  try {
    if (!target) {
      throw new Error("No website is currently connected.");
    }
    tab = await checkTab(
      target.tabId,
      target.configured,
      target.expected
    );
  } catch (error) {
    await disconnect(app.id);
    if (message.type === "target:get") {
      return result(null);
    }
    throw error;
  }
  if (message.type === "target:get") {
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
  if (![
    "source:get",
    "target:get",
    "target:connect",
    "target:disconnect",
    "workflow:execute"
  ].includes(message?.type)) {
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
tabs.onRemoved.addListener(id => {
  queue(id, () => storage.session.remove([
    sourceKey(id),
    targetKey(id)
  ])).catch(error => {
    console.error("Session cleanup failed:", error);
  });
});