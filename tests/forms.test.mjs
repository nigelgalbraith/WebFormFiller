import test from "node:test";
import assert from "node:assert/strict";
import { createFormDrafts, buildConfig, formatConfig } from "../js/core/configBuilder.js";
import { loadWebsiteConfig, getWebsiteConfig, loadLookupFiles, readLookupFile } from "../js/core/configManager.js";
import { createWorkflowManager } from "../js/core/workflowManager.js";
import { mapForm } from "../js/core/fieldMapper.js";

// Only simulate the known fixture selector. Firefox handles real CSS parsing.
globalThis.document = { querySelector(selector) { assert.equal(selector, "#name"); return null; } };

const url = "https://example.test/customer?id=4#details";
const field = { formIndex: 0, formName: "Customer", label: "Name", type: "text", selector: "#name" };
const drafts = () => createFormDrafts([field]);
const file = text => ({ name: "test.json", text: async () => text });

test("Duplicate form and field labels receive unique IDs", () => {
  const [a, b] = createFormDrafts([field, { ...field, selector: "#other" }, { ...field, formIndex: 1 }]);
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.rows[0].field.id, a.rows[1].field.id);
});

test("An empty scan cannot be exported", () => {
  assert.throws(() => buildConfig(url, createFormDrafts([])));
});

test("Fields requiring review stay out of the export", () => {
  const rows = createFormDrafts([field, { ...field, type: "checkbox", selector: "#agree" }]);
  assert.equal(buildConfig(url, rows).forms[0].mappings.length, 1);
});

test("Unsupported URLs and embedded credentials are rejected", () => {
  for (const invalid of ["file:///example", "https://user:pass@example.test/"]) {
    assert.throws(() => buildConfig(invalid, drafts()));
  }
});

test("Builder output loads back into Form Filler with URL and mappings intact", async () => {
  const config = buildConfig(url, drafts());
  const loaded = await loadWebsiteConfig(file(formatConfig(config)));
  assert.equal(loaded.url, url);
  assert.deepEqual(loaded, config);
  const [instruction] = mapForm(loaded.forms[0].id, { name: "Sam" });
  assert.equal(instruction.selector, "#name");
  assert.equal(instruction.value, "Sam");
});

test("Invalid JSON leaves the working configuration intact", async () => {
  const loaded = await loadWebsiteConfig(file(formatConfig(buildConfig(url, drafts()))));
  await assert.rejects(loadWebsiteConfig(file("{")));
  assert.equal(getWebsiteConfig(), loaded);
});

test("Missing, duplicate or empty CSV replacements preserve the existing lookup", async () => {
  const config = buildConfig(url, drafts());
  const source = "names.csv";
  Object.assign(config.forms[0].sections[0].fields[0], {
    type: "lookup", source, search_fields: ["Name"], display: "{Name}", populate: { Name: "name" }
  });
  const csv = { name: source, text: async () => "\uFEFFName\nSam" };
  await loadWebsiteConfig(file(formatConfig(config)), [csv]);
  for (const files of [[], [csv, csv], [{ ...csv, size: 0 }]]) {
    assert.throws(() => loadLookupFiles(files));
    assert.equal(await readLookupFile(source), "Name\nSam");
  }
});

test("Workflow validates all steps before executing any action", async () => {
  const config = await loadWebsiteConfig(file(formatConfig(buildConfig(url, drafts()))));
  const { STATE_KEYS } = globalThis.WebFormFillerConstants;
  const state = new Map([[STATE_KEYS.FORM_ID, config.forms[0].id]]);
  const manager = createWorkflowManager({ state, events: { emit() {} } });
  let cleared = 0;
  const api = { getValues: () => ({}), clearForm: () => cleared++ };
  const clear = { action: "clear" };
  assert.equal(await manager.execute({ label: "Invalid", steps: [clear, { action: "invalid" }] }, api), false);
  assert.equal(cleared, 0);
  assert.equal(await manager.execute({ label: "Clear", steps: [clear] }, api), true);
  assert.equal(cleared, 1);
  assert.equal(manager.isRunning(), false);
  manager.destroy();
});
