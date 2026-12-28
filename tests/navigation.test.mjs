import test from "node:test";
import assert from "node:assert/strict";
import { buildNavigationPane } from "../js/panes/navigationPane.js";
import { createEventBus } from "../js/core/eventBus.js";

const { NAVIGATION_ITEMS, NAVIGATION_PAGES, PAGE_REGISTRY } = globalThis.WebFormFillerConstants;
globalThis.browser = {
  storage: { local: {}, session: {} },
  runtime: { getURL: file => "moz-extension://demo/" + file }
};

test("Every registered page exports the expected initialiser", async () => {
  for (const definition of Object.values(PAGE_REGISTRY)) {
    const module = await import(new URL(definition.module, new URL("../js/app.js", import.meta.url)));
    assert.equal(typeof module[definition.initialise], "function", definition.module);
  }
});

test("All navigation items reference registered routes", () => {
  for (const item of NAVIGATION_ITEMS) {
    for (const page of item.pages) assert.ok(Object.hasOwn(PAGE_REGISTRY, page), item.label);
    if (item.target !== undefined) assert.ok(Object.hasOwn(PAGE_REGISTRY, item.target), item.label);
    else assert.ok(item.event, item.label);
  }
});

// Minimal DOM for navigation events. No browser or website is opened.
class Element extends EventTarget {
  children = [];
  append(...nodes) { this.children.push(...nodes); }
  setAttribute(name, value) { this[name] = value; }
  contains(node) { return this === node || this.children.some(child => child.contains(node)); }
  closest() { return this; }
  focus() { document.activeElement = this; }
  fire(type, target = this, key = "") {
    const event = new Event(type);
    Object.defineProperty(event, "target", { value: target });
    event.key = key;
    this.dispatchEvent(event);
  }
}

function setup(page) {
  const mobile = Object.assign(new EventTarget(), { matches: true });
  const opened = [];
  const assigned = [];
  globalThis.document = Object.assign(new EventTarget(), { createElement: () => new Element() });
  globalThis.window = {
    matchMedia: () => mobile,
    location: {
      search: "?page=" + page,
      href: "moz-extension://demo/index.html?page=" + page + "&x=1#old",
      assign: url => assigned.push(url)
    },
    open: (...args) => opened.push(args)
  };
  const pane = buildNavigationPane({}, { events: createEventBus() });
  const [toggle, menu] = pane.node.children;
  return { pane, toggle, menu, opened, assigned };
}

for (const page of [NAVIGATION_PAGES.FORM, NAVIGATION_PAGES.BUILDER]) {
  test("Help opens separately from " + (page || "Form Filler"), () => {
    const { pane, toggle, menu, opened, assigned } = setup(page);
    toggle.fire("click");
    const help = menu.children.find(button => button.textContent === "Help");
    assert.ok(help);
    menu.fire("click", help);
    assert.deepEqual(opened, [["moz-extension://demo/index.html?page=help", "_blank", "noopener,noreferrer"]]);
    assert.deepEqual(assigned, []);
    assert.ok(menu.hidden);
    pane.destroy();
  });
}

test("Guide changes preserve the tab and clear the previous anchor", () => {
  const { pane, toggle, menu, opened, assigned } = setup("help");
  toggle.fire("click");
  assert.ok(menu.children[0].disabled);
  menu.fire("click", menu.children[1]);
  assert.deepEqual(assigned, ["moz-extension://demo/index.html?page=config-help&x=1"]);
  assert.deepEqual(opened, []);
  pane.destroy();
});

test("Escape closes the mobile menu and cleanup removes listeners", () => {
  const { pane, toggle, menu } = setup("builder");
  assert.ok(menu.hidden);
  toggle.fire("click");
  assert.equal(menu.hidden, false);
  pane.node.fire("keydown", pane.node, "Escape");
  assert.ok(menu.hidden);
  assert.equal(document.activeElement, toggle);
  pane.destroy();
  toggle.fire("click");
  assert.ok(menu.hidden);
});
