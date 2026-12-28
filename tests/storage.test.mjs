import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { loadWebsiteConfig } from "../js/core/configManager.js";
import { createFormDrafts, buildConfig } from "../js/core/configBuilder.js";

// In-memory substitutes for the storage methods used by the extension.
function storageArea() {
  const data = new Map();
  return {
    async get(key) {
      if (key === null) return structuredClone(Object.fromEntries(data));
      return data.has(key) ? { [key]: structuredClone(data.get(key)) } : {};
    },
    async set(values) {
      for (const [key, value] of Object.entries(values)) data.set(key, structuredClone(value));
    },
    async remove(keys) {
      for (const key of [keys].flat()) data.delete(key);
    },
    clear() { data.clear(); }
  };
}

const local = storageArea();
const session = storageArea();
globalThis.browser = { storage: { local, session } };
globalThis.document = { querySelector: () => null };
if (!navigator.locks) {
  Object.defineProperty(navigator, "locks", { value: { request: (_, run) => run() } });
}
const store = await import("../js/core/storageManager.js");
const url = "https://example.test/form";
const password = "Dummy test passphrase";
const csv = { name: "names.csv", text: async () => "Name\nSample Customer" };

beforeEach(async () => {
  local.clear();
  session.clear();
  const config = buildConfig(url, createFormDrafts([
    { label: "Name", type: "text", selector: "#name" }
  ]));
  Object.assign(config.forms[0].sections[0].fields[0], {
    type: "lookup", source: csv.name, search_fields: ["Name"], display: "{Name}", populate: { Name: "name" }
  });
  await loadWebsiteConfig({ name: "demo.json", text: async () => JSON.stringify(config) }, [csv]);
});

test("Short passwords fail without creating a master password", async () => {
  await assert.rejects(store.unlockStorage("x".repeat(store.MIN_PASSWORD_LENGTH - 1), true));
  assert.equal(await store.hasMasterPassword(), false);
});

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

test("Reset requires confirmation and preserves unrelated settings", async () => {
  await local.set({ theme: "dark" });
  await store.unlockStorage(password, true);
  await store.saveWebsiteSettings(url);
  await assert.rejects(store.resetStorage("no"));
  assert.equal(await store.hasMasterPassword(), true);
  await store.resetStorage("RESET");
  assert.deepEqual(await local.get(null), { theme: "dark" });
  assert.equal(await store.isStorageUnlocked(), false);
});
