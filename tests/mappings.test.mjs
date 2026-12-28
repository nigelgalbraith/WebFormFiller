import test from "node:test";
import assert from "node:assert/strict";
import { buildMappings, resolveValue } from "../js/core/fieldMapper.js";

const mapping = { value: "{name}", targets: [" #customer "] };

test("Placeholder values retain their original types", () => {
  for (const value of [false, true, 0, 42]) {
    assert.equal(resolveValue("{field}", { field: value }), value);
  }
});

test("Combined placeholders produce trimmed text", () => {
  assert.equal(resolveValue(" {first} {last} ", { first: "Sam", last: "Example" }), "Sam Example");
});

test("Unknown and inherited fields are rejected", () => {
  assert.throws(() => resolveValue("{missing}", {}));
  assert.throws(() => resolveValue("{constructor}", {}));
});

test("Empty fields require explicit permission to clear an existing value", () => {
  for (const [overwrite, skip] of [[false, false], [false, true], [true, true]]) {
    assert.deepEqual(buildMappings([mapping], { name: "" }, overwrite, skip), []);
  }
  assert.deepEqual(buildMappings([mapping], { name: "" }, true, false), [
    { selector: "#customer", value: "", overwrite_existing: true }
  ]);
});

test("Identical targets are deduplicated", () => {
  assert.equal(buildMappings([mapping, mapping], { name: "Sam" }).length, 1);
});

test("Conflicting values for one target are rejected", () => {
  const other = { value: "Alex", targets: ["#customer"] };
  assert.throws(() => buildMappings([mapping, other], { name: "Sam" }), /conflict/i);
});
