// IMPORTS
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderMarkdown } from "../js/core/markdownRenderer.js";
import { loadWebsiteConfig } from "../js/core/configManager.js";


// CONSTANTS
const {
  USER_PAGE,
  CONFIG_PAGE,
  USER_FILE,
  CONFIG_FILE
} = globalThis.WebFormFillerConstants.HELP_SETTINGS;

const guides = new Map([
  [USER_PAGE, USER_FILE],
  [CONFIG_PAGE, CONFIG_FILE]
]);

const documents = new Map();
const root = "moz-extension://demo/";


// DOCUMENT SIMULATION
/** Simulates the document elements required by the Markdown renderer */
class Element {
  children = [];

  constructor(tag) {
    this.tag = tag;
  }

  append(...items) {
    this.children.push(...items);
  }

  set textContent(value) {
    this.children = [value];
  }

  get textContent() {
    return this.children.map(child =>
      typeof child === "string" ? child : child.textContent
    ).join("");
  }

  get lastElementChild() {
    return this.children.at(-1);
  }

  all() {
    return [this, ...this.children.flatMap(child =>
      typeof child === "string" ? [] : child.all()
    )];
  }
}


// BROWSER ENVIRONMENT
globalThis.document = {
  createElement: tag => new Element(tag),
  createDocumentFragment: () => new Element("fragment"),
  querySelector: () => null
};

globalThis.browser = {
  runtime: {
    getURL: file => root + file
  }
};


// HELPERS
/** Reads project files using consistent line endings */
function read(file) {
  return readFileSync(new URL("../" + file, import.meta.url), "utf8")
    .replace(/\r\n?/g, "\n");
}


/** Collects JSON examples and reports missing closing fences */
function examples(file) {
  const lines = read(file).split("\n");
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const fence = lines[i].trim();
    if (!fence.startsWith("```")) continue;
    const start = ++i;
    while (i < lines.length && lines[i].trim() !== "```") i++;
    assert.ok(i < lines.length, file + " has an unclosed block at line " + start);
    if (fence.slice(3).trim().toLowerCase() === "json") {
      blocks.push({
        line: start + 1,
        text: lines.slice(start, i).join("\n")
      });
    }
  }
  return blocks;
}


// VERSION CONSISTENCY
test("Both offline guides match the manifest version", () => {
  const { version } = JSON.parse(read("manifest.json"));
  for (const file of guides.values()) {
    const heading = read(file).match(/^\*\*Version (\S+)/m);
    assert.ok(heading, file + " is missing its version");
    assert.equal(heading[1], version, file + " has an outdated version");
  }
});


test("README release heading and package name match the manifest", () => {
  const { version } = JSON.parse(read("manifest.json"));
  const text = read("README.md");
  const heading = text.match(/^## What['’]s new in (\S+)/m);
  assert.equal(heading?.[1], version);
  assert.ok(text.includes("dist/WebFormFiller-" + version + ".zip"));
});


// GUIDE RENDERING
for (const [page, file] of guides) {
  const text = read(file);
  const nodes = renderMarkdown(text).all();
  documents.set(page, nodes);
  test(file + " renders its links, headings and tables", () => {
    assert.ok(nodes.some(node => node.tag === "h1"));
    assert.ok(nodes.some(node => node.tag === "table"));
    const links = nodes.filter(node => node.tag === "a");
    assert.equal(links.length, (text.match(/\]\(/g) || []).length);
  });
}


// DOCUMENTATION LINKS
test("Local guide links resolve and external links use HTTPS", () => {
  for (const [page, nodes] of documents) {
    for (const link of nodes.filter(node => node.tag === "a")) {
      const url = new URL(link.href, root + "index.html?page=" + page);
      if (url.protocol === "https:") {
        assert.equal(link.rel, "noopener noreferrer");
        continue;
      }
      assert.equal(url.protocol, "moz-extension:");
      assert.equal(url.host, "demo");
      const target = documents.get(url.searchParams.get("page"));
      assert.ok(target, url.href);
      if (url.hash) {
        assert.ok(
          target.some(node => node.id === url.hash.slice(1)),
          url.href
        );
      }
    }
  }
});


// JSON EXAMPLES
test("All documented JSON examples contain valid JSON", () => {
  for (const file of ["README.md", ...guides.values()]) {
    const blocks = examples(file);
    if (file === CONFIG_FILE) assert.ok(blocks.length > 0);
    for (const block of blocks) {
      assert.doesNotThrow(
        () => JSON.parse(block.text),
        file + " contains invalid JSON near line " + block.line
      );
    }
  }
});


test("The working example loads into Form Filler", async () => {
  const [example] = examples(CONFIG_FILE);
  assert.ok(example, "Missing working configuration");
  const loaded = await loadWebsiteConfig({
    name: "ExampleConfig.json",
    text: async () => example.text
  });
  assert.deepEqual(loaded, JSON.parse(example.text));
});


test("Offline help preserves JSON examples exactly", () => {
  const nodes = documents.get(CONFIG_PAGE);
  const rendered = nodes.filter(node => node.tag === "pre")
    .map(node => node.textContent);
  for (const block of examples(CONFIG_FILE)) {
    assert.ok(
      rendered.includes(block.text),
      "JSON example changed during rendering near line " + block.line
    );
  }
});


// MARKDOWN SAFETY
test("HTML and unsupported link schemes stay inert", () => {
  const text = "<script>example</script> [link](javascript:example) [data](data:text/plain,x)";
  const nodes = renderMarkdown(text).all();
  assert.ok(!nodes.some(node => ["script", "a"].includes(node.tag)));
});