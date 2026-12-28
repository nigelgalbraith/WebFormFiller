import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  clearWebsiteConfig,
  getLookupSettings,
  hasLookupFiles,
  loadWebsiteConfig,
  readLookupFile
} from "../js/core/configManager.js";

const ROOT = new URL("../", import.meta.url);
const WITH_LOOKUP = "roboFormChristchurchConfig.json";
const WITHOUT_LOOKUP = "roboFormNoLookupConfig.json";
const STREETS = "christchurchStreets.csv";
const COLUMNS = ["Street", "Suburb", "City", "Postcode"];
const GUIDES = ["README.md", "USER_GUIDE.md", "CONFIGURATION.md"];

globalThis.document = { querySelector: () => null };
beforeEach(() => clearWebsiteConfig());

function sampleFile(folder, name) {
  const directory = new URL(folder + "/", ROOT);
  assert.ok(readdirSync(directory).includes(name), "Missing or miscapitalised " + folder + "/" + name);
  const data = readFileSync(new URL(name, directory));
  assert.ok(data.length, name + " is empty");
  return { name, size: data.length, text: async () => data.toString("utf8") };
}

function lookupFields(config) {
  return config.forms
    .flatMap(form => form.sections)
    .flatMap(section => section.fields)
    .filter(field => field.type === "lookup");
}

async function loadChristchurch() {
  const config = sampleFile("config-sample", WITH_LOOKUP);
  const csv = sampleFile("lookups-sample", STREETS);
  return loadWebsiteConfig(config, [csv]);
}

test("RoboForm without lookups works without a CSV folder", async () => {
  const config = await loadWebsiteConfig(sampleFile("config-sample", WITHOUT_LOOKUP));
  assert.ok(config.forms.length);
  assert.equal(lookupFields(config).length, 0);
  assert.equal(hasLookupFiles(), false);
});

test("Christchurch lookups resolve the exact CSV filename", async () => {
  const fields = lookupFields(await loadChristchurch());
  assert.ok(fields.length, "Expected a Christchurch lookup");
  assert.ok(hasLookupFiles());
  for (const field of fields) {
    assert.equal(getLookupSettings(field).source, STREETS);
  }
});

test("Christchurch CSV includes data and every column used by the lookup", async () => {
  const fields = lookupFields(await loadChristchurch());
  const [header, ...rows] = (await readLookupFile(STREETS)).split(/\r?\n/);
  const columns = header.split(",");
  assert.deepEqual(columns, COLUMNS);
  assert.ok(rows.some(row => row.trim()), "CSV contains no data rows");
  for (const field of fields) {
    const settings = getLookupSettings(field);
    const display = Array.from(settings.display.matchAll(/\{([^{}]+)\}/g), match => match[1]);
    for (const column of [...settings.search_fields, ...display, ...Object.keys(settings.populate)]) {
      assert.ok(columns.includes(column), "Missing CSV column " + column);
    }
  }
});

for (const guide of GUIDES) {
  test(guide + " uses the exact sample filenames and paths", () => {
    const text = readFileSync(new URL(guide, ROOT), "utf8");
    const references = text.match(/[\w.-]+\.(?:json|csv)\b/gi) || [];
    for (const name of [WITH_LOOKUP, WITHOUT_LOOKUP, STREETS]) {
      assert.ok(references.includes(name), "Missing reference to " + name);
      for (const reference of references) {
        if (reference.toLowerCase() === name.toLowerCase()) assert.equal(reference, name);
      }
      if (guide === "README.md" && name === STREETS) continue;
      const folder = name === STREETS ? "lookups-sample" : "config-sample";
      assert.ok(text.includes(folder + "/" + name), "Incorrect sample path for " + name);
    }
  });
}
