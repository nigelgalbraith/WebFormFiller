import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderMarkdown } from "../js/core/markdownRenderer.js";

class Element {
  children = [];
  constructor(tag) { this.tag = tag; }
  append(...items) { this.children.push(...items); }
  set textContent(value) { this.children = [value]; }
  get textContent() {
    return this.children.map(child => typeof child === "string" ? child : child.textContent).join("");
  }
  get lastElementChild() { return this.children.at(-1); }
  all() {
    return [this, ...this.children.flatMap(child => typeof child === "string" ? [] : child.all())];
  }
}

globalThis.document = {
  createElement: tag => new Element(tag),
  createDocumentFragment: () => new Element("fragment")
};
globalThis.browser = { runtime: { getURL: file => "moz-extension://demo/" + file } };
const { USER_PAGE, CONFIG_PAGE, USER_FILE, CONFIG_FILE } = globalThis.WebFormFillerConstants.HELP_SETTINGS;
const guides = new Map([[USER_PAGE, USER_FILE], [CONFIG_PAGE, CONFIG_FILE]]);
const documents = new Map();

for (const [page, file] of guides) {
  const text = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const nodes = renderMarkdown(text).all();
  documents.set(page, nodes);
  test(file + " renders its links, headings and tables", () => {
    assert.ok(nodes.some(node => node.tag === "h1"));
    assert.ok(nodes.some(node => node.tag === "table"));
    assert.equal(nodes.filter(node => node.tag === "a").length, (text.match(/\]\(/g) || []).length);
  });
}

test("Local guide links resolve and external links use HTTPS", () => {
  for (const [page, nodes] of documents) {
    for (const link of nodes.filter(node => node.tag === "a")) {
      const url = new URL(link.href, "moz-extension://demo/index.html?page=" + page);
      if (url.protocol === "https:") {
        assert.equal(link.rel, "noopener noreferrer");
        continue;
      }
      assert.equal(url.protocol, "moz-extension:");
      assert.equal(url.host, "demo");
      const target = documents.get(url.searchParams.get("page"));
      assert.ok(target, url.href);
      if (url.hash) assert.ok(target.some(node => node.id === url.hash.slice(1)), url.href);
    }
  }
});

test("HTML and unsupported link schemes stay inert", () => {
  const nodes = renderMarkdown("<script>example</script> [link](javascript:example) [data](data:text/plain,x)").all();
  assert.ok(!nodes.some(node => ["script", "a"].includes(node.tag)));
});
