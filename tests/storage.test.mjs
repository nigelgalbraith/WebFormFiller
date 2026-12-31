// IMPORTS
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { loadWebsiteConfig } from "../js/core/configManager.js";
import { createFormDrafts, buildConfig } from "../js/core/configBuilder.js";


// STORAGE SIMULATION
/** Creates an independent in-memory browser storage area */
function storageArea() {
  const data = new Map();
  return {
    async get(key) {
      if (key === null) return structuredClone(Object.fromEntries(data));
      return data.has(key) ? { [key]: structuredClone(data.get(key)) } : {};
    },
    async set(values) {
      for (const [key, value] of Object.entries(values)) {
        data.set(key, structuredClone(value));
      }
    },
    async remove(keys) {
      for (const key of [keys].flat()) data.delete(key);
    },
    clear() {
      data.clear();
    }
  };
}


// BROWSER ENVIRONMENT
const local = storageArea();
const session = storageArea();

globalThis.browser = { storage: { local, session } };
globalThis.document = { querySelector: () => null };

if (!navigator.locks) {
  Object.defineProperty(navigator, "locks", {
    value: { request: (_, run) => run() }
  });
}


// CONSTANTS
const store = await import("../js/core/storageManager.js");
const { AUTO_LOCK } = store;
const { STORAGE } = globalThis.WebFormFillerConstants;

const minute = 60_000;
const url = "https://example.test/form";
const password = "Dummy test passphrase";
const csv = {
  name: "names.csv",
  text: async () => "Name\nSample Customer"
};


// TEST CLOCK
/** Simulates elapsed time without waiting for real timeouts */
function clock(t) {
  let now = Date.UTC(2026, 0, 1);
  t.mock.method(Date, "now", () => now);
  return milliseconds => { now += milliseconds; };
}


// VALIDATION
/** Confirms that locking removes all active session information */
async function checkLocked() {
  const data = await session.get(null);
  assert.equal(Object.hasOwn(data, STORAGE.SESSION_KEY), false);
  assert.equal(Object.hasOwn(data, AUTO_LOCK.ACTIVITY), false);
  assert.equal(await store.isStorageUnlocked(), false);
  assert.equal(await store.getAutoLockDeadline(), null);
}


// SETUP
/** Creates a clean configuration and storage environment for each test */
beforeEach(async () => {
  local.clear();
  session.clear();
  const config = buildConfig(url, createFormDrafts([
    {
      label: "Name",
      type: "text",
      selector: "#name"
    }
  ]));
  Object.assign(config.forms[0].sections[0].fields[0], {
    type: "lookup",
    source: csv.name,
    search_fields: ["Name"],
    display: "{Name}",
    populate: { Name: "name" }
  });
  await loadWebsiteConfig({
    name: "demo.json",
    text: async () => JSON.stringify(config)
  }, [csv]);
});


// MASTER PASSWORD
test("Short passwords fail without creating a master password", async () => {
  await assert.rejects(
    store.unlockStorage("x".repeat(store.MIN_PASSWORD_LENGTH - 1), true)
  );
  assert.equal(await store.hasMasterPassword(), false);
});


// ENCRYPTED STORAGE
test("Encrypted JSON and CSV survive a new session", async () => {
  const key = await store.unlockStorage(password, true);
  await store.saveWebsiteSettings(url, true);
  const persisted = JSON.stringify(await local.get(null));
  for (const secret of [password, key, "Sample Customer", "demo.json", csv.name]) {
    assert.equal(persisted.includes(secret), false);
  }
  session.clear();
  await assert.rejects(store.loadWebsiteSettings(url));
  await assert.rejects(store.unlockStorage("Wrong test passphrase"));
  assert.equal(await store.isStorageUnlocked(), false);
  await store.unlockStorage(password);
  const saved = await store.loadWebsiteSettings(url);
  assert.equal(JSON.parse(await saved.configFile.text()).url, url);
  assert.equal(await saved.lookupFiles[0].text(), await csv.text());
});


test("Remembering is scoped to the origin and forgetting removes the entry", async () => {
  await store.unlockStorage(password, true);
  await store.saveWebsiteSettings(url);
  assert.equal(await store.loadWebsiteSettings("https://example.test:8443/"), null);
  assert.equal(await store.loadWebsiteSettings("http://example.test/"), null);
  const saved = await store.loadWebsiteSettings("https://example.test/other");
  assert.deepEqual(saved.lookupFiles, []);
  await store.removeWebsiteSettings(url);
  assert.equal(await store.loadWebsiteSettings(url), null);
});


// PASSWORD RECOVERY
test("Recovery replaces the old key and preserves the saved configuration", async () => {
  const key = await store.unlockStorage(password, true);
  await store.saveWebsiteSettings(url);
  await store.lockStorage();
  const next = "Replacement test password";
  const replacement = await store.recoverStorage(key, next);
  assert.ok(replacement && replacement !== key);
  await store.lockStorage();
  await assert.rejects(store.recoverStorage(key, password));
  await store.unlockStorage(next);
  assert.equal((await store.loadWebsiteSettings(url)).configFile.name, "demo.json");
});


// STORAGE RESET
test("Reset requires confirmation and preserves unrelated settings", async () => {
  await store.setAutoLockMinutes(15);
  await local.set({ theme: "dark" });
  await store.unlockStorage(password, true);
  await store.saveWebsiteSettings(url);
  await assert.rejects(store.resetStorage("no"));
  assert.equal(await store.hasMasterPassword(), true);
  assert.equal(await store.getAutoLockMinutes(), 15);
  await store.resetStorage("RESET");
  assert.equal(await store.getAutoLockMinutes(), 0);
  assert.deepEqual(await local.get(null), { theme: "dark" });
  await checkLocked();
});


// AUTOMATIC LOCKING PREFERENCES
test("Default stays unlocked until the browser session ends", async t => {
  const advance = clock(t);
  assert.equal(await store.getAutoLockMinutes(), 0);
  await store.unlockStorage(password, true);
  advance(24 * 60 * minute);
  assert.equal(await store.getAutoLockDeadline(), null);
  assert.equal(await store.isStorageUnlocked(), true);
  session.clear();
  await checkLocked();
});


test("All supported timeouts persist across browser sessions", async () => {
  for (const minutes of [5, 15, 30, 60, 0]) {
    await store.setAutoLockMinutes(minutes);
    session.clear();
    assert.equal(await store.getAutoLockMinutes(), minutes);
    assert.equal(await store.getAutoLockDeadline(), null);
  }
});


test("Invalid timeouts preserve the previous preference", async () => {
  await store.setAutoLockMinutes(15);
  for (const value of [-1, 7, 90, "5", null]) {
    await assert.rejects(store.setAutoLockMinutes(value), RangeError);
    assert.equal(await store.getAutoLockMinutes(), 15);
  }
});


// SESSION ACTIVITY AND EXPIRY
test("Activity extends the deadline but cannot revive an expired session", async t => {
  const advance = clock(t);
  await store.setAutoLockMinutes(5);
  await store.unlockStorage(password, true);
  assert.equal(await store.getAutoLockDeadline(), Date.now() + 5 * minute);
  advance(5 * minute - 1);
  assert.equal(await store.recordStorageActivity(), true);
  assert.equal(await store.getAutoLockDeadline(), Date.now() + 5 * minute);
  advance(5 * minute - 1);
  assert.equal(await store.isStorageUnlocked(), true);
  advance(1);
  assert.equal(await store.recordStorageActivity(), false);
  await checkLocked();
});


test("Expired storage blocks reads even before an alarm fires", async t => {
  const advance = clock(t);
  await store.setAutoLockMinutes(5);
  await store.unlockStorage(password, true);
  await store.saveWebsiteSettings(url, true);
  advance(5 * minute);
  await assert.rejects(store.loadWebsiteSettings(url));
  await checkLocked();
  await store.unlockStorage(password);
  const saved = await store.loadWebsiteSettings(url);
  assert.equal(JSON.parse(await saved.configFile.text()).url, url);
  assert.equal(await saved.lookupFiles[0].text(), await csv.text());
  assert.equal(await store.getAutoLockDeadline(), Date.now() + 5 * minute);
});


test("Changing the timeout restarts or disables the active timer", async t => {
  const advance = clock(t);
  await store.unlockStorage(password, true);
  await store.setAutoLockMinutes(5);
  advance(4 * minute);
  await store.setAutoLockMinutes(15);
  assert.equal(await store.getAutoLockDeadline(), Date.now() + 15 * minute);
  advance(2 * minute);
  assert.equal(await store.isStorageUnlocked(), true);
  await store.setAutoLockMinutes(0);
  assert.equal(await store.getAutoLockDeadline(), null);
  advance(60 * minute);
  assert.equal(await store.isStorageUnlocked(), true);
});


// MANUAL LOCKING
test("Manual locking clears the session and keeps the timeout", async () => {
  await store.setAutoLockMinutes(30);
  await store.unlockStorage(password, true);
  await store.lockStorage();
  await checkLocked();
  assert.equal(await store.recordStorageActivity(), false);
  assert.equal(await store.getAutoLockMinutes(), 30);
});


// INVALID SESSION DATA
test("Missing or future activity timestamps lock a timed session", async t => {
  clock(t);
  await store.setAutoLockMinutes(5);
  await store.unlockStorage(password, true);
  await session.remove(AUTO_LOCK.ACTIVITY);
  assert.equal(await store.isStorageUnlocked(), false);
  await checkLocked();
  await store.unlockStorage(password);
  await session.set({
    [AUTO_LOCK.ACTIVITY]: Date.now() + minute
  });
  assert.equal(await store.isStorageUnlocked(), false);
  await checkLocked();
});