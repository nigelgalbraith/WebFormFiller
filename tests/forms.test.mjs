// IMPORTS
import test from "node:test";
import assert from "node:assert/strict";
import {
  createFormDrafts,
  shareField,
  separateField,
  buildConfig,
  formatConfig
} from "../js/core/configBuilder.js";
import {
  loadWebsiteConfig,
  getWebsiteConfig,
  loadLookupFiles,
  readLookupFile
} from "../js/core/configManager.js";
import { createWorkflowManager } from "../js/core/workflowManager.js";
import { mapForm } from "../js/core/fieldMapper.js";


// CONSTANTS
const {
  BUILDER_ERRORS: errors,
  ERROR_MESSAGES
} = globalThis.WebFormFillerConstants;


// TEST ENVIRONMENT
/** Simulates the simple ID selectors used by these tests */
globalThis.document = {
  querySelector(selector) {
    assert.match(selector, /^#[a-z]+$/i);
    return null;
  }
};


// TEST FIXTURES
const url = "https://example.test/customer?id=4#details";

const field = {
  formIndex: 0,
  formName: "Customer",
  label: "Name",
  type: "text",
  selector: "#name"
};

const other = {
  ...field,
  formIndex: 1,
  selector: "#other"
};

const nz = {
  value: "NZ",
  label: "New Zealand"
};

const au = {
  value: "AU",
  label: "Australia"
};

const country = {
  ...field,
  label: "Country",
  type: "dropdown",
  options: [nz, au]
};


// HELPERS
/** Creates a standard single-field draft */
function drafts() {
  return createFormDrafts([field]);
}


/** Creates an in-memory JSON configuration file */
function file(text) {
  return {
    name: "test.json",
    text: async () => text
  };
}


/** Combines detected website fields into one Form Filler form */
function combined(first = field, second = other) {
  return createFormDrafts([first, second], true)[0];
}


/** Returns the exported fields from a generated configuration */
function exported(form) {
  return buildConfig(url, [form]).forms[0].sections[0].fields;
}


// FIELD DETECTION
test("Duplicate form and field labels receive unique IDs", () => {
  const [a, b] = createFormDrafts([
    field,
    { ...field, selector: "#other" },
    { ...field, formIndex: 1 }
  ]);
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.rows[0].field.id, a.rows[1].field.id);
});


test("An empty scan cannot be exported", () => {
  assert.throws(() => buildConfig(url, createFormDrafts([])));
});


test("Fields requiring review stay out of the export", () => {
  const rows = createFormDrafts([
    field,
    { ...field, type: "checkbox", selector: "#agree" }
  ]);
  assert.equal(buildConfig(url, rows).forms[0].mappings.length, 1);
});


test("Unsupported URLs and embedded credentials are rejected", () => {
  for (const invalid of ["file:///example", "https://user:pass@example.test/"]) {
    assert.throws(() => buildConfig(invalid, drafts()));
  }
});


test("Combined drafts retain website tabs, forms and standalone fields", () => {
  const forms = createFormDrafts([
    { ...field, tabId: "details" },
    { ...other, tabId: "billing" },
    { label: "City", type: "text", selector: "#city" }
  ], true);
  assert.equal(forms.length, 1);
  const [a, b, c] = forms[0].rows;
  assert.deepEqual([a.tabId, b.tabId], ["details", "billing"]);
  assert.deepEqual([a.formIndex, b.formIndex], [0, 1]);
  assert.equal(c.standalone, true);
  assert.equal(exported(forms[0]).length, 3);
});


// SHARED FIELDS
test("Shared fields retain separate destinations and mapping groups", async () => {
  const form = combined();
  const [a, b] = form.rows;
  a.group = "details";
  b.group = "billing";
  b.field.default = "Sam";
  b.field.required = true;
  shareField(form, b, a);
  const config = buildConfig(url, [form]);
  const loaded = await loadWebsiteConfig(file(formatConfig(config)));
  const fields = loaded.forms[0].sections[0].fields;
  assert.equal(fields.length, 1);
  assert.equal(fields[0].default, "Sam");
  assert.equal(fields[0].required, true);
  const values = { name: "Alex" };
  const all = mapForm(form.id, values);
  assert.deepEqual(all.map(i => [i.selector, i.value]), [
    ["#name", "Alex"],
    ["#other", "Alex"]
  ]);
  assert.deepEqual(mapForm(form.id, values, "billing"), [all[1]]);
  assert.deepEqual(mapForm(form.id, values, "details"), [all[0]]);
});


test("Separating a shared field makes its settings independent", () => {
  const form = combined();
  const [a, b] = form.rows;
  shareField(form, b, a);
  assert.equal(a.field, b.field);
  separateField(form, b);
  b.field.label = "Billing Name";
  assert.notEqual(a.field.id, b.field.id);
  assert.equal(a.field.label, "Name");
  assert.equal(exported(form).length, 2);
});


test("Excluding the original destination keeps the shared source", () => {
  const form = combined();
  const [a, b] = form.rows;
  shareField(form, b, a);
  a.included = false;
  const result = buildConfig(url, [form]).forms[0];
  assert.deepEqual(result.mappings, [
    {
      value: "{name}",
      targets: ["#other"]
    }
  ]);
  assert.equal(result.sections[0].fields[0].id, "name");
});


test("Sharing rejects conflicting defaults", () => {
  const form = combined();
  const [a, b] = form.rows;
  a.field.default = "Alex";
  b.field.default = "Sam";
  assert.throws(() => shareField(form, b, a), {
    message: errors.CONFLICTING_DEFAULTS("Name")
  });
  assert.notEqual(a.field, b.field);
});


test("Text fields cannot share with incompatible controls", () => {
  for (const type of ["number", "date", "time", "checkbox", "dropdown", "lookup", "constant"]) {
    const form = combined(field, { ...other, type });
    const [a, b] = form.rows;
    for (const [row, source] of [[a, b], [b, a]]) {
      assert.throws(() => shareField(form, row, source), {
        message: errors.INCOMPATIBLE_FIELD("Name")
      });
    }
    assert.notEqual(a.field, b.field);
  }
});


test("Text-based fields share in both directions and retain the source type", () => {
  const types = ["text", "email", "tel", "url", "textarea"];
  for (const sourceType of types) {
    for (const destinationType of types) {
      const form = combined(
        { ...field, type: sourceType },
        { ...other, type: destinationType }
      );
      const [source, destination] = form.rows;
      shareField(form, destination, source);
      assert.equal(destination.field, source.field);
      assert.equal(exported(form)[0].type, sourceType);
    }
  }
});


test("One email field supplies both contact and accounts email destinations", async () => {
  const form = combined(
    {
      ...field,
      label: "Email",
      type: "email",
      websiteType: "email",
      selector: "#contact"
    },
    {
      ...other,
      label: "Accounts Email",
      websiteType: "text",
      selector: "#accounts"
    }
  );
  const [contact, accounts] = form.rows;
  shareField(form, accounts, contact);
  assert.equal(accounts.websiteType, "text");
  const config = buildConfig(url, [form]);
  const loaded = await loadWebsiteConfig(file(formatConfig(config)));
  const fields = loaded.forms[0].sections[0].fields;
  assert.equal(fields.length, 1);
  assert.equal(fields[0].type, "email");
  const email = "alex@example.test";
  const instructions = mapForm(form.id, { email });
  assert.deepEqual(instructions.map(item => [item.selector, item.value]), [
    ["#contact", email],
    ["#accounts", email]
  ]);
  separateField(form, accounts);
  assert.equal(exported(form).length, 2);
  assert.equal(accounts.websiteType, "text");
});


// DROPDOWN OPTIONS
test("Detected options preserve values, labels and the selected default", () => {
  const [form] = createFormDrafts([country]);
  const [row] = form.rows;
  assert.equal(row.included, true);
  row.field.default = "NZ";
  const [saved] = exported(form);
  assert.deepEqual(saved.options, [nz, au]);
  assert.equal(saved.default, "NZ");
  row.field.default = "New Zealand";
  assert.throws(() => exported(form), {
    message: errors.INVALID_DEFAULT
  });
});


test("Missing or duplicate dropdown options require review", () => {
  for (const options of [[], [nz, nz]]) {
    const [form] = createFormDrafts([{ ...country, options }]);
    const [row] = form.rows;
    assert.equal(row.needsReview, true);
    assert.equal(row.included, false);
    row.included = true;
    assert.throws(() => exported(form), {
      message: options.length
        ? errors.INVALID_OPTIONS
        : ERROR_MESSAGES.MISSING_DROPDOWN_OPTIONS_FOR(row.field.id)
    });
  }
});


test("Shared dropdowns must support every source option", () => {
  const form = combined(country, {
    ...country,
    selector: "#other",
    options: [nz]
  });
  const [a, b] = form.rows;
  assert.throws(() => shareField(form, b, a), {
    message: errors.INVALID_OPTION("Country")
  });
  shareField(form, a, b);
  assert.deepEqual(exported(form)[0].options, [nz]);
});


// CONSTANTS AND DEFAULTS
test("Hidden constants export fixed values without changing the draft", () => {
  const [form] = drafts();
  const source = form.rows[0].field;
  Object.assign(source, {
    type: "constant",
    visible: false,
    required: true,
    default: "Sam"
  });
  const before = structuredClone(source);
  const [saved] = exported(form);
  assert.equal(saved.value, "Sam");
  assert.equal(saved.visible, false);
  assert.equal(saved.required, false);
  assert.equal(Object.hasOwn(saved, "default"), false);
  assert.deepEqual(source, before);
  source.value = "  ";
  assert.throws(() => exported(form), {
    message: errors.MISSING_CONSTANT("Name")
  });
});


test("Checkbox defaults accept Boolean false and reject text", () => {
  const [form] = createFormDrafts([
    { ...field, type: "checkbox" }
  ]);
  const [row] = form.rows;
  row.included = true;
  row.field.default = false;
  assert.equal(exported(form)[0].default, false);
  row.field.default = "false";
  assert.throws(() => exported(form), {
    message: ERROR_MESSAGES.INVALID_CHECKBOX_OR_RADIO_BUTTON_VALUE
  });
});


// EXPORT VALIDATION
test("Duplicate website destinations are rejected", () => {
  const form = combined(field, field);
  assert.throws(() => exported(form), {
    message: ERROR_MESSAGES.CONFLICTING_MAPPINGS_FOR_SELECTOR("#name")
  });
});


test("Lookups cannot populate excluded fields", () => {
  const form = combined();
  const [a, b] = form.rows;
  Object.assign(a.field, {
    type: "lookup",
    source: "names.csv",
    populate: { Name: b.field.id }
  });
  b.included = false;
  assert.throws(() => exported(form), {
    message: errors.EXCLUDED_FIELD(b.field.id, a.field.label)
  });
  b.included = true;
  assert.equal(exported(form).length, 2);
});


// CONFIGURATION LOADING
test("Builder output loads back into Form Filler with URL and mappings intact", async () => {
  const config = buildConfig(url, drafts());
  const loaded = await loadWebsiteConfig(file(formatConfig(config)));
  assert.equal(loaded.url, url);
  assert.deepEqual(loaded, config);
  const [instruction] = mapForm(loaded.forms[0].id, {
    name: "Sam"
  });
  assert.equal(instruction.selector, "#name");
  assert.equal(instruction.value, "Sam");
});


test("Invalid JSON leaves the working configuration intact", async () => {
  const loaded = await loadWebsiteConfig(
    file(formatConfig(buildConfig(url, drafts())))
  );
  await assert.rejects(loadWebsiteConfig(file("{")));
  assert.equal(getWebsiteConfig(), loaded);
});


// CSV LOOKUPS
test("Missing, duplicate or empty CSV replacements preserve the existing lookup", async () => {
  const config = buildConfig(url, drafts());
  const source = "names.csv";
  Object.assign(config.forms[0].sections[0].fields[0], {
    type: "lookup",
    source,
    search_fields: ["Name"],
    display: "{Name}",
    populate: { Name: "name" }
  });
  const csv = {
    name: source,
    text: async () => "\uFEFFName\nSam"
  };
  await loadWebsiteConfig(file(formatConfig(config)), [csv]);
  for (const files of [[], [csv, csv], [{ ...csv, size: 0 }]]) {
    assert.throws(() => loadLookupFiles(files));
    assert.equal(await readLookupFile(source), "Name\nSam");
  }
});


// WORKFLOW VALIDATION
test("Workflow validates all steps before executing any action", async () => {
  const config = await loadWebsiteConfig(
    file(formatConfig(buildConfig(url, drafts())))
  );
  const { STATE_KEYS } = globalThis.WebFormFillerConstants;
  const state = new Map([
    [STATE_KEYS.FORM_ID, config.forms[0].id]
  ]);
  const manager = createWorkflowManager({
    state,
    events: { emit() {} }
  });
  let cleared = 0;
  const api = {
    getValues: () => ({}),
    clearForm: () => cleared++
  };
  const clear = { action: "clear" };
  assert.equal(await manager.execute({
    label: "Invalid",
    steps: [clear, { action: "invalid" }]
  }, api), false);
  assert.equal(cleared, 0);
  assert.equal(await manager.execute({
    label: "Clear",
    steps: [clear]
  }, api), true);
  assert.equal(cleared, 1);
  assert.equal(manager.isRunning(), false);
  manager.destroy();
});